import { productMedia } from "./product-media";
import type { ProductVariantRow } from "@/types/database";

export function resolveProductMedia(productSlug?: string | null, categorySlug?: string | null) {
  if (!productSlug && categorySlug && ["labios", "rostro", "ojos", "sets", "accesorios", "cuidado"].includes(categorySlug)) {
    return { imageUrl: `/images/categories/${categorySlug}.jpg`, images: [] };
  }
  return productMedia(productSlug ?? "");
}

export function resolveProductImage(categorySlug?: string | null, productSlug?: string | null) {
  return resolveProductMedia(productSlug, categorySlug).imageUrl;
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
