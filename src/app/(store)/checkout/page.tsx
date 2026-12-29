import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutPreview } from "@/features/cart/components/checkout-preview";
import { getPublicCatalog } from "@/features/catalog/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Vista previa de compra",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  if (isSupabaseConfigured()) notFound();
  // El catálogo local es la referencia incluso al entrar directamente por URL.
  const products = await getPublicCatalog();
  const variants = products.flatMap((product) =>
    product.variants.filter((variant) => variant.is_active).map((variant) => ({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: variant.id,
      variantName: variant.name,
      shadeHex: variant.shade_hex,
      priceCents: variant.price_cents ?? product.base_price_cents,
      imageUrl: product.variantImages?.[variant.id] || product.imageUrl,
      maxStock: variant.stock_quantity,
    }))
  );
  return <CheckoutPreview variants={variants} />;
}
