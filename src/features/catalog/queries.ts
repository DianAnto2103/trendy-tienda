import { cache } from "react";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { matchesSearch, normalizeSearch, searchTerms, type SearchEntry } from "./search";
import productCopy from "@/data/product-copy.json";
import { publicAttributes } from "./attributes";
import { productMedia } from "./product-media";
import { getSupabasePublicConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { displayNames, groupProducts, selectedVariant, type CatalogVariant } from "./variant-groups";
import { formatPen, resolveProductImage } from "@/features/catalog/utils";
import { inCategory, inCollection, merchandising, storeFor, type Store } from "./taxonomy";
import { previewCategories, previewProducts } from "./preview";
import type {
  Database,
  CategoryRow,
  ProductImageRow,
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

type CatalogClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export const getPublicCategories = cache(async (): Promise<PublicCategory[]> => {
  if (!isSupabaseConfigured()) return previewCategories.filter((item) => item.is_active);

  return loadCategories(await createSupabaseServerClient());
});

async function loadCategories(supabase: CatalogClient): Promise<PublicCategory[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error("No se pudieron cargar las categorías.");
  return data.map((row) => ({ ...row, store: storeFor(row.slug) }));
}

type ImageRow = Pick<ProductImageRow, "product_id" | "variant_id" | "url" | "is_primary" | "sort_order">;

async function fetchImages(supabase: CatalogClient): Promise<ImageRow[]> {
  // Supabase entrega como máximo 1000 filas por consulta: se leen por tandas.
  const data: ImageRow[] = [];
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
  return data;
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

  const imagesByProduct = new Map<string, ImageRow[]>();
  for (const image of images) {
    const list = imagesByProduct.get(image.product_id) ?? [];
    list.push(image);
    imagesByProduct.set(image.product_id, list);
  }
  return products.map(({ attributes, ...product }) => {
    const cat = product.category_id ? categoryById.get(product.category_id) : null;
    return {
      ...product,
      attributes: publicAttributes(attributes),
      ...merchandising(attributes),
      ...productMedia(product.slug, imagesByProduct.get(product.id)),
      category: cat ? { id: cat.id, slug: cat.slug, name: cat.name } : null,
      store: storeFor(cat?.slug),
      variants: variantsByProduct.get(product.id) ?? [],
    };
  });
}

export function displayPrice(product: PublicProduct) {
  return selectedVariant(product)?.price_cents ?? product.base_price_cents;
}

function searchText(product: PublicProduct, variantName?: string) {
  const names = displayNames(product.slug, product.variants[0]?.name);
  return normalizeSearch([
    names?.productName, names?.variantName,
    product.name, product.vendor, product.short_description, product.category?.name,
    product.attributes?.finish, product.attributes?.coverage, product.attributes?.size,
    ...(product.attributes?.benefits ?? []), ...(product.attributes?.skinTypes ?? []),
    variantName ?? product.variants.map((v) => v.name).join(" "),
  ].join(" "));
}

function filterProducts(products: PublicProduct[], filters: CatalogFilters) {
  const terms = searchTerms(filters.query ?? "");
  const category = filters.categorySlug?.toLowerCase();
  const items = products.filter((product) => {
    if (product.status !== "active") return false;
    if (filters.store && product.store !== filters.store) return false;
    if (category && !inCategory(product, category)) return false;
    if (filters.collection && !inCollection(product, filters.collection, displayPrice(product))) return false;
    if (!filters.query?.trim()) return true;
    return terms.length > 0 && matchesSearch(terms, searchText(product));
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

// Solo para fichas existentes sin descripción. Nunca incorpora inventario o precios.
const copyBySlug = new Map(productCopy.flatMap((entry) => entry.slugs.map((slug) => [slug, entry] as const)));
function withProductCopy(product: PublicProduct): PublicProduct {
  const local = copyBySlug.get(product.slug);
  return {
    ...product,
    vendor: product.vendor || local?.vendor,
    description: product.description?.trim() || local?.description || null,
  };
}

const readCatalog = cache(async (): Promise<PublicProduct[]> => {
  if (!isSupabaseConfigured()) return previewProducts;

  return loadProducts(await createSupabaseServerClient(), getPublicCategories());
});

async function loadProducts(supabase: CatalogClient, categoriesPromise: Promise<PublicCategory[]>) {
  const [categories, products, variants, images] = await Promise.all([
    categoriesPromise,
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
    fetchImages(supabase),
  ]);
  if (products.error || variants.error) throw new Error("No se pudo cargar el catálogo.");
  return assembleProducts(products.data, categories, variants.data, images);
}

// Este índice es común a todas las visitas. Usar únicamente la sesión anónima
// y devolver campos públicos, sin perfiles, inventario exacto ni atributos privados.
export async function getPublicSearchIndex(): Promise<SearchEntry[]> {
  "use cache";
  cacheLife({ stale: 0, revalidate: 15, expire: 45 });

  let rows: PublicProduct[];
  if (isSupabaseConfigured()) {
    const { url, anonKey } = getSupabasePublicConfig();
    const client = createClient<Database>(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    rows = await loadProducts(client, loadCategories(client));
  } else {
    rows = previewProducts;
  }

  const source = new Map(rows.map((row) => [row.id, row]));
  const index: SearchEntry[] = [];
  for (const product of groupProducts(filterProducts(rows, {}))) {
    for (const variant of product.variants.length ? product.variants : [undefined]) {
      const original = variant && source.get(variant.product_id);
      index.push({
        name: product.name,
        slug: product.slug,
        variantId: variant?.id,
        option: variant && !/^(estándar|default title)$/i.test(variant.name) ? variant.name : undefined,
        priceCents: variant?.price_cents ?? product.base_price_cents,
        imageUrl: (variant && product.variantImages?.[variant.id]) || product.imageUrl,
        available: Boolean(variant && variant.stock_quantity > 0),
        keywords: searchText(original || product, variant?.name),
      });
    }
  }
  return index;
}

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
    Number(!b.imageUrl.endsWith("/sin-foto.svg")) - Number(!a.imageUrl.endsWith("/sin-foto.svg")) ||
    Number(b.category_id === product.category_id) - Number(a.category_id === product.category_id)
  );
  return candidates.slice(0, 4);
}

export const getPublicProductBySlug = cache(async (slug: string) => {
  const rows = await readCatalog();
  const original = rows.find((row) => row.slug === slug && row.status === "active");
  if (!original) return { product: null, related: [] };

  const catalog = groupProducts(rows.filter((row) => row.store === original.store && row.status === "active").map(withProductCopy));
  const group = catalog.find((item) => item.id === original.id ||
    item.variants.some((v) => v.lots?.some((lot) => lot.product_id === original.id)));
  if (!group) return { product: null, related: [] };
  // También se puede abrir un enlace guardado antes de agrupar los tonos.
  const product = group.initialVariantId
    ? { ...group, initialVariantId: original.variants[0]?.id }
    : group;
  return { product, related: relatedProducts(product, catalog) };
});
