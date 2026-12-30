import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { displayNames } from "@/features/catalog/variant-groups";
import { reconcileCart } from "./availability";
import type { CartItem } from "./cart-context";

export async function checkCart(items: CartItem[], signal: AbortSignal) {
  if (!isSupabaseConfigured()) {
    const { previewProducts } = await import("../catalog/preview");
    signal.throwIfAborted();
    const products = previewProducts.filter((product) => product.status === "active");
    const variants = products.flatMap((product) => product.variants.filter((v) => v.is_active));
    return reconcileCart(items, variants, products);
  }

  const supabase = createSupabaseBrowserClient();
  const result: CartItem[] = [];
  // Limitar la longitud de las URL de PostgREST.
  for (let offset = 0; offset < items.length; offset += 40) {
    const batch = items.slice(offset, offset + 40);
    const [variants, products] = await Promise.all([
      supabase.from("product_variants")
        .select("id,product_id,price_cents,stock_quantity,name,shade_hex")
        .eq("is_active", true)
        .in("id", batch.map((item) => item.variantId))
        .abortSignal(signal),
      supabase.from("products")
        .select("id,slug,name,base_price_cents")
        .eq("status", "active")
        .in("id", [...new Set(batch.map((item) => item.productId))])
        .abortSignal(signal),
    ]);
    if (variants.error || products.error) throw new Error("No se pudo verificar la bolsa.");
    const checked = reconcileCart(batch, variants.data, products.data);
    for (const item of checked) {
      const names = displayNames(item.productSlug, item.variantName);
      result.push(names ? { ...item, ...names } : item);
    }
  }
  return result;
}
