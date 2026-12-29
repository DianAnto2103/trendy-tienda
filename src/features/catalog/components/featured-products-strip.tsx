import { isSupabaseConfigured } from "@/lib/supabase/config";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getPublicCatalog } from "@/features/catalog/queries";

export async function FeaturedProductsStrip() {
  if (!isSupabaseConfigured()) return null;
  const products = await getPublicCatalog({ limit: 8 });

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="featured-products-heading"
      className="border-t border-border/70 bg-white py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-rose">
              Lo más deseado
            </p>
            <h2
              id="featured-products-heading"
              className="mt-1.5 font-serif text-[1.75rem] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[2.15rem]"
            >
              Favoritos de Trendy
            </h2>
          </div>

          <Link
            href="/catalogo"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-wine transition-colors hover:underline"
          >
            <span>Ver todo el catálogo</span>
            <ArrowRight className="size-4" strokeWidth={1.7} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
