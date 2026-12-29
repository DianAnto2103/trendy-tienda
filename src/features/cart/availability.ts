import type { CartItem } from "./cart-context";

type Variant = {
  id: string;
  product_id: string;
  price_cents: number | null;
  stock_quantity: number;
  name: string;
  shade_hex: string | null;
};
type Product = { id: string; slug: string; name: string; base_price_cents: number };

export function reconcileCart(items: CartItem[], variants: Variant[], products: Product[]) {
  const byVariant = new Map(variants.map((row) => [row.id, row]));
  const byProduct = new Map(products.map((row) => [row.id, row]));
  return items.map((item) => {
    const variant = byVariant.get(item.variantId);
    const product = byProduct.get(item.productId);
    if (!product || !variant || variant.product_id !== item.productId) {
      return { ...item, maxStock: 0 };
    }
    // Conserva la cantidad elegida. El cliente decide cómo resolver un faltante.
    return {
      ...item,
      productName: product.name,
      productSlug: product.slug,
      variantName: variant.name,
      shadeHex: variant.shade_hex,
      maxStock: variant.stock_quantity,
      priceCents: variant.price_cents ?? product.base_price_cents,
    };
  });
}
