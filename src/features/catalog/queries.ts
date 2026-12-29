import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  defaultVariant,
  formatPen,
  resolveProductImage,
  resolveProductMedia,
} from "@/features/catalog/utils";
import { previewCategories, previewProducts } from "./preview";
import type {
  CategoryRow,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";

export { formatPen, resolveProductImage };

type Store = "collection" | "store";
type PublicCategory = CategoryRow & { store: Store };

export interface PublicProduct extends ProductRow {
  category: Pick<CategoryRow, "id" | "name" | "slug"> | null;
  variants: ProductVariantRow[];
  imageUrl: string;
  images?: string[];
  vendor?: string;
  collections?: string[];
  optionName?: string;
  variantImages?: Record<string, string>;
  snapshot?: boolean;
  store?: Store;
}

export interface CatalogFilters {
  categorySlug?: string;
  query?: string;
  sort?: "featured" | "price-asc" | "price-desc" | "newest";
  limit?: number;
  store?: Store;
  collection?: string;
}

const STORE_CATEGORIES = new Set(["salud-y-cuidado-personal", "juguetes", "ropa-y-calzado"]);

function storeFor(slug?: string): Store {
  return slug && STORE_CATEGORIES.has(slug) ? "store" : "collection";
}

export const getPublicCategories = cache(async (): Promise<PublicCategory[]> => {
  if (!isSupabaseConfigured()) return previewCategories.filter((item) => item.is_active);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error("No se pudieron cargar las categorías.");
  return data.map((row) => ({ ...row, store: storeFor(row.slug) }));
});

function assembleProducts(
  products: ProductRow[],
  categories: Pick<CategoryRow, "id" | "name" | "slug">[],
  variants: ProductVariantRow[],
  uploadedImages: ProductImageRow[] = []
): PublicProduct[] {
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const variantsByProduct = new Map<string, ProductVariantRow[]>();
  for (const variant of variants) {
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.product_id, list);
  }

  const imagesByProduct = new Map<string, ProductImageRow[]>();
  for (const img of uploadedImages) {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push(img);
    imagesByProduct.set(img.product_id, list);
  }

  return products.map((product) => {
    const cat = product.category_id ? categoryById.get(product.category_id) : null;
    const customImages = imagesByProduct.get(product.id) ?? [];
    if (customImages.length > 0) {
      const [primary, ...rest] = customImages;
      return {
        ...product,
        category: cat ? { id: cat.id, slug: cat.slug, name: cat.name } : null,
        store: storeFor(cat?.slug),
        variants: variantsByProduct.get(product.id) ?? [],
        imageUrl: primary.url,
        images: rest.length > 0 ? rest.map((r) => r.url) : undefined,
      };
    }

    const media = resolveProductMedia(product.slug, cat?.slug);
    return {
      ...product,
      category: cat ? { id: cat.id, slug: cat.slug, name: cat.name } : null,
      store: storeFor(cat?.slug),
      variants: variantsByProduct.get(product.id) ?? [],
      imageUrl: media.imageUrl,
      images: media.images.length > 0 ? media.images : undefined,
    };
  });
}

export function displayPrice(product: PublicProduct) {
  return defaultVariant(product.variants)?.price_cents ?? product.base_price_cents;
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f.]/g, "").toLowerCase().trim();
}

function belongsToCollection(product: PublicProduct, collection: string) {
  if (product.collections?.includes(collection) || product.category?.slug === collection) return true;
  // La copia local conserva las colecciones originales de Shopify.
  if (product.snapshot || product.collections) return false;
  if (collection === "nuevos-productos") return true;
  const original = product.compare_at_price_cents;
  if (!original) return false;
  const price = displayPrice(product);
  if (collection === "sale") return price < original;
  if (collection === "50-off") return price * 2 === original;
  return false;
}

function filterProducts(products: PublicProduct[], filters: CatalogFilters) {
  const words = normalize(filters.query || "").split(/\s+/).filter(Boolean);
  const category = filters.categorySlug?.toLowerCase();
  const items = products.filter((product) => {
    if (product.status !== "active") return false;
    if (filters.store && product.store !== filters.store) return false;
    if (category && product.category?.slug.toLowerCase() !== category) return false;
    if (filters.collection && !belongsToCollection(product, filters.collection)) return false;
    if (!words.length) return true;
    const content = normalize([
      product.name, product.vendor, product.short_description, product.category?.name,
      ...product.variants.map((v) => v.name),
    ].join(" "));
    return words.every((word) => content.includes(word));
  });

  if (filters.sort === "price-asc") {
    items.sort((a, b) => displayPrice(a) - displayPrice(b));
  } else if (filters.sort === "price-desc") {
    items.sort((a, b) => displayPrice(b) - displayPrice(a));
  } else if (filters.sort === "newest" || filters.collection === "nuevos-productos") {
    items.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  } else {
    items.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  }
  return filters.limit && filters.limit > 0 ? items.slice(0, filters.limit) : items;
}

const readCatalog = cache(async (): Promise<PublicProduct[]> => {
  if (!isSupabaseConfigured()) return previewProducts;

  const supabase = await createSupabaseServerClient();
  const [categories, products, variants, uploadedImages] = await Promise.all([
    getPublicCategories(),
    supabase
      .from("products")
      .select("*")
      .eq("status", "active")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("product_variants")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("product_images")
      .select("*")
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);
  if (products.error || variants.error) throw new Error("No se pudo cargar el catálogo.");
  return assembleProducts(
    products.data,
    categories,
    variants.data,
    uploadedImages.error ? [] : (uploadedImages.data ?? [])
  );
});

export async function getPublicCatalog(filters: CatalogFilters = {}): Promise<PublicProduct[]> {
  return filterProducts(await readCatalog(), filters);
}

function relatedProducts(product: PublicProduct, options: PublicProduct[]) {
  const candidates = options.filter((other) =>
    other.status === "active" && other.id !== product.id && other.store === product.store
  );
  candidates.sort((a, b) =>
    Number(b.category_id === product.category_id) - Number(a.category_id === product.category_id)
  );
  return candidates.slice(0, 4);
}

export const getPublicProductBySlug = cache(async (slug: string) => {
  if (!isSupabaseConfigured()) {
    const product = previewProducts.find((row) => row.status === "active" && row.slug === slug) ?? null;
    return { product, related: product ? relatedProducts(product, previewProducts) : [] };
  }

  const supabase = await createSupabaseServerClient();
  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw new Error("No se pudo cargar el producto.");
  if (!product) return { product: null, related: [] };

  const relatedQuery = supabase
    .from("products")
    .select("*")
    .eq("status", "active")
    .neq("id", product.id)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(4);

  const { data: related, error: relatedError } = await (product.category_id
    ? relatedQuery.eq("category_id", product.category_id)
    : relatedQuery.is("category_id", null));
  if (relatedError) throw new Error("No se pudieron cargar los productos relacionados.");

  const products = [product, ...related];
  const [categories, variants, uploadedImages] = await Promise.all([
    product.category_id
      ? supabase.from("categories").select("id, name, slug")
          .eq("is_active", true)
          .eq("id", product.category_id)
      : { data: [], error: null },
    supabase
      .from("product_variants")
      .select("*")
      .eq("is_active", true)
      .in("product_id", products.map((p) => p.id))
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("product_images")
      .select("*")
      .in("product_id", products.map((p) => p.id))
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);
  if (categories.error || variants.error) throw new Error("No se pudo cargar el detalle del producto.");

  const [main, ...others] = assembleProducts(
    products,
    categories.data,
    variants.data,
    uploadedImages.error ? [] : (uploadedImages.data ?? [])
  );
  return { product: main, related: relatedProducts(main, others) };
});
