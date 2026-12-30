import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { displayNames, groupProducts, selectedVariant, withVariantPhoto, type CatalogVariant } from "./variant-groups";
import { formatPen, resolveProductImage } from "@/features/catalog/utils";
import { inCategory, inCollection, merchandising, storeFor, type Store } from "./taxonomy";
import { previewCategories, previewProducts } from "./preview";
import type {
  CategoryRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";

export { formatPen, resolveProductImage };

type PublicCategory = CategoryRow & { store: Store };

export interface PublicProduct extends ProductRow {
  category: Pick<CategoryRow, "id" | "name" | "slug"> | null;
  variants: CatalogVariant[];
  initialVariantId?: string;
  imageUrl: string;
  images?: string[];
  vendor?: string;
  collections?: string[];
  optionName?: string;
  variantImages?: Record<string, string>;
  snapshot?: boolean;
  priceGroup?: string;
  shopifyOrder?: number;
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

type ImageRow = { product_id: string; variant_id: string | null; url: string; is_primary: boolean; sort_order: number };

async function fetchImages(): Promise<ImageRow[]> {
  // product_images aún no figura en types/database.ts
  const supabase = (await createSupabaseServerClient()) as unknown as SupabaseClient;
  // Supabase entrega como máximo 1000 filas por consulta: se leen por tandas.
  const data: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await supabase
      .from("product_images")
      .select("product_id, variant_id, url, is_primary, sort_order")
      .order("is_primary", { ascending: false })
      .order("sort_order")
      .order("id")
      .range(from, from + 999);
    // Las instalaciones anteriores pueden no tener aún la tabla de imágenes.
    if (page.error?.code === "42P01" || page.error?.code === "PGRST205") return [];
    if (page.error) throw new Error("No se pudieron cargar las imágenes.");
    data.push(...page.data);
    if (page.data.length < 1000) break;
  }
  // Solo rutas locales o de Supabase Storage: next/image rechaza otros dominios.
  return (data as unknown as ImageRow[]).filter(
    (row) => {
      if (row.url.startsWith("/images/")) return true;
      try {
        const url = new URL(row.url);
        return url.protocol === "https:" && url.hostname.endsWith(".supabase.co")
          && url.pathname.startsWith("/storage/v1/object/public/");
      } catch {
        return false;
      }
    }
  );
}

function assembleProducts(
  products: ProductRow[],
  categories: Pick<CategoryRow, "id" | "name" | "slug">[],
  variants: ProductVariantRow[],
  images: ImageRow[]
): PublicProduct[] {
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const variantsByProduct = new Map<string, ProductVariantRow[]>();
  for (const variant of variants) {
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.product_id, list);
  }

  return products.map(({ attributes, ...product }) => {
    const cat = product.category_id ? categoryById.get(product.category_id) : null;
    const photos = images.filter((image) => image.product_id === product.id);
    const main = photos.find((image) => image.is_primary && !image.variant_id)
      ?? photos.find((image) => !image.variant_id) ?? photos[0];
    const rest = photos.filter((image) => image !== main);
    const assembled = withVariantPhoto({
      ...product,
      ...merchandising(attributes),
      category: cat ? { id: cat.id, slug: cat.slug, name: cat.name } : null,
      store: storeFor(cat?.slug),
      variants: variantsByProduct.get(product.id) ?? [],
      imageUrl: main?.url ?? "/images/catalog/sin-foto.svg",
      images: rest.map((image) => image.url),
      variantImages: Object.fromEntries(
        photos.flatMap((image) => (image.variant_id ? [[image.variant_id, image.url]] : []))
      ),
    });
    // Sin foto propia: se usa la local solo si el slug coincide exactamente.
    const local = previewProducts.find((item) => item.slug === product.slug);
    return !main && local && assembled.imageUrl === "/images/catalog/sin-foto.svg"
      ? { ...assembled, imageUrl: local.imageUrl, images: local.images }
      : assembled;
  });
}

export function displayPrice(product: PublicProduct) {
  return selectedVariant(product)?.price_cents ?? product.base_price_cents;
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f.]/g, "").toLowerCase().trim();
}

function filterProducts(products: PublicProduct[], filters: CatalogFilters) {
  const words = normalize(filters.query || "").split(/\s+/).filter(Boolean);
  const category = filters.categorySlug?.toLowerCase();
  const items = products.filter((product) => {
    if (product.status !== "active") return false;
    if (filters.store && product.store !== filters.store) return false;
    if (category && !inCategory(product, category)) return false;
    if (filters.collection && !inCollection(product, filters.collection, displayPrice(product))) return false;
    if (!words.length) return true;
    const names = displayNames(product.slug, product.variants[0]?.name);
    const content = normalize([
      names?.productName, names?.variantName,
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
    items.sort((a, b) => {
      if (filters.store === "store") {
        const difference = (a.shopifyOrder ?? Infinity) - (b.shopifyOrder ?? Infinity);
        if (difference) return difference;
      }
      const hasPhoto = (p: PublicProduct) => Number(!p.imageUrl.endsWith("/sin-foto.svg"));
      return hasPhoto(b) - hasPhoto(a) || Number(b.is_featured) - Number(a.is_featured);
    });
  }
  return items;
}

const readCatalog = cache(async (): Promise<PublicProduct[]> => {
  if (!isSupabaseConfigured()) return previewProducts;

  const supabase = await createSupabaseServerClient();
  const [categories, products, variants, images] = await Promise.all([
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
    fetchImages(),
  ]);
  if (products.error || variants.error) throw new Error("No se pudo cargar el catálogo.");
  return assembleProducts(products.data, categories, variants.data, images);
});

export async function getCatalogRows(filters: CatalogFilters = {}) {
  return filterProducts(await readCatalog(), filters);
}

export async function getPublicCatalog(filters: CatalogFilters = {}): Promise<PublicProduct[]> {
  const items = groupProducts(await getCatalogRows(filters));
  return filters.limit && filters.limit > 0 ? items.slice(0, filters.limit) : items;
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
  const rows = await readCatalog();
  const original = rows.find((row) => row.slug === slug && row.status === "active");
  if (!original) return { product: null, related: [] };

  const catalog = groupProducts(rows.filter((row) => row.store === original.store && row.status === "active"));
  const group = catalog.find((item) => item.id === original.id ||
    item.variants.some((v) => v.lots?.some((lot) => lot.product_id === original.id)));
  if (!group) return { product: null, related: [] };
  // También se puede abrir un enlace guardado antes de agrupar los tonos.
  const product = group.initialVariantId
    ? { ...group, initialVariantId: original.variants[0]?.id }
    : group;
  return { product, related: relatedProducts(product, catalog) };
});
