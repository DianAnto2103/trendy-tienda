import type { ProductVariantRow } from "@/types/database";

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

export function defaultVariant(variants: ProductVariantRow[]) {
  return variants.find((v) => v.stock_quantity > 0) ?? variants[0] ?? null;
}

export function productHref(slug: string, variantId?: string) {
  const path = `/producto/${encodeURIComponent(slug)}`;
  return variantId ? `${path}?variante=${encodeURIComponent(variantId)}` : path;
}
