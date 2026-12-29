import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CategoryRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";

export interface PublicProduct extends ProductRow {
  category: Pick<CategoryRow, "id" | "name" | "slug"> | null;
  variants: ProductVariantRow[];
  imageUrl: string;
}

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  labios: "/images/categories/labios.jpg",
  rostro: "/images/categories/rostro.jpg",
  ojos: "/images/categories/ojos.jpg",
  sets: "/images/categories/sets.jpg",
  accesorios: "/images/categories/accesorios.jpg",
  cuidado: "/images/categories/cuidado.jpg",
};

const DEFAULT_PRODUCT_IMAGE = "/images/campaigns/beauty-essentials.jpg";

export function resolveProductImage(categorySlug?: string | null): string {
  if (!categorySlug) return DEFAULT_PRODUCT_IMAGE;
  return CATEGORY_FALLBACK_IMAGES[categorySlug] ?? DEFAULT_PRODUCT_IMAGE;
}

export function formatPen(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export async function getPublicCategories(): Promise<CategoryRow[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  return data ?? [];
}

export interface CatalogFilters {
  categorySlug?: string;
  query?: string;
  sort?: "featured" | "price-asc" | "price-desc" | "newest";
  limit?: number;
}

export async function getPublicCatalog(
  filters: CatalogFilters = {}
): Promise<PublicProduct[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const [{ data: categoriesData }, { data: productsData }, { data: variantsData }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("is_active", true),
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
    ]);

  const categories = categoriesData ?? [];
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const variantsByProduct = new Map<string, ProductVariantRow[]>();
  for (const variant of variantsData ?? []) {
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.product_id, list);
  }

  let items: PublicProduct[] = (productsData ?? []).map((product) => {
    const cat = product.category_id
      ? (categoryById.get(product.category_id) ?? null)
      : null;
    return {
      ...product,
      category: cat,
      variants: variantsByProduct.get(product.id) ?? [],
      imageUrl: resolveProductImage(cat?.slug),
    };
  });

  if (filters.categorySlug) {
    const target = filters.categorySlug.toLowerCase();
    items = items.filter((item) => item.category?.slug.toLowerCase() === target);
  }

  if (filters.query) {
    const q = filters.query.trim().toLowerCase();
    if (q) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.short_description ?? "").toLowerCase().includes(q) ||
          (item.category?.name ?? "").toLowerCase().includes(q) ||
          item.variants.some((v) => v.name.toLowerCase().includes(q))
      );
    }
  }

  if (filters.sort === "price-asc") {
    items.sort((a, b) => a.base_price_cents - b.base_price_cents);
  } else if (filters.sort === "price-desc") {
    items.sort((a, b) => b.base_price_cents - a.base_price_cents);
  } else if (filters.sort === "newest") {
    items.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  if (filters.limit && filters.limit > 0) {
    items = items.slice(0, filters.limit);
  }

  return items;
}

export async function getPublicProductBySlug(
  slug: string
): Promise<{ product: PublicProduct | null; related: PublicProduct[] }> {
  if (!isSupabaseConfigured()) {
    return { product: null, related: [] };
  }

  const allProducts = await getPublicCatalog();
  const product = allProducts.find((p) => p.slug === slug) ?? null;

  if (!product) {
    return { product: null, related: [] };
  }

  const related = allProducts
    .filter(
      (p) =>
        p.id !== product.id &&
        (product.category?.id ? p.category?.id === product.category.id : true)
    )
    .slice(0, 4);

  return { product, related };
}
