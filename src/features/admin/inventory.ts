import type { ProductVariantRow } from "@/types/database";

export const LOW_STOCK_LIMIT = 5;

export function isLowStock(
  variant: Pick<ProductVariantRow, "is_active" | "stock_quantity">
): boolean {
  return variant.is_active && variant.stock_quantity <= LOW_STOCK_LIMIT;
}
