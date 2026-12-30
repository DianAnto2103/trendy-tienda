import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { displayNames, matchingSlugs } from "@/features/catalog/variant-groups";
import { reconcileCart } from "./availability";
import type { CartItem } from "./cart-context";

export async function checkCart(items: CartItem[], signal: AbortSignal) {
  const pools: CartItem[][] = [];
  if (!isSupabaseConfigured()) {
    const { previewProducts } = await import("../catalog/preview");
    signal.throwIfAborted();
    const products = previewProducts.filter((product) => product.status === "active");
    const variants = products.flatMap((product) => product.variants.filter((v) => v.is_active));
    return { checked: reconcileCart(items, variants, products), pools };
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
  // Solo estos tonos tienen varias referencias. Comprobar también la otra
  // permite volver a aumentar la cantidad tras quitar su última unidad.
  const slugs = [...new Set(result.flatMap((item) => matchingSlugs(item.productSlug)))];
  if (slugs.length) {
    const products = await supabase.from("products")
      .select("id,slug,category_id,base_price_cents,compare_at_price_cents")
      .eq("status", "active").in("slug", slugs).abortSignal(signal);
    if (products.error) throw new Error("No se pudo verificar la bolsa.");
    const variants = await supabase.from("product_variants")
      .select("id,product_id,price_cents,stock_quantity,name,shade_hex")
      .eq("is_active", true).in("product_id", products.data.map((p) => p.id)).abortSignal(signal);
    if (variants.error) throw new Error("No se pudo verificar la bolsa.");
    for (const item of result) {
      const matches = matchingSlugs(item.productSlug);
      if (!matches.length || pools.some((pool) => pool.some((lot) => lot.variantId === item.variantId))) continue;
      const source = products.data.find((p) => p.id === item.productId);
      if (!source || !item.maxStock) continue;
      const lots: CartItem[] = [];
      for (const slug of matches) {
        const product = products.data.find((p) => p.slug === slug);
        if (!product || product.category_id !== source.category_id ||
            product.compare_at_price_cents !== source.compare_at_price_cents) continue;
        const active = variants.data.filter((v) => v.product_id === product.id);
        const variant = active[0];
        if (active.length !== 1 || variant.name !== "Estándar" || !variant.stock_quantity ||
            (variant.price_cents ?? product.base_price_cents) !== item.priceCents) continue;
        lots.push({
          ...item, productId: product.id, productSlug: slug, variantId: variant.id,
          shadeHex: variant.shade_hex, quantity: 0, maxStock: variant.stock_quantity,
        });
      }
      if (lots.length > 1 && lots.some((lot) => lot.variantId === item.variantId)) pools.push(lots);
    }
  }
  return { checked: result, pools };
}
