import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductDetailView } from "@/features/catalog/components/product-detail-view";
import { getPublicProductBySlug } from "@/features/catalog/queries";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getPublicProductBySlug(slug);

  if (!product) {
    return { title: "Producto no encontrado" };
  }

  return {
    title: product.name,
    description:
      product.short_description ??
      `Descubre ${product.name} en Trendy Maquillaje.`,
  };
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { product, related } = await getPublicProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <>
      <ProductDetailView product={product} />

      {related.length > 0 ? (
        <section
          aria-labelledby="related-products-heading"
          className="border-t border-border bg-white py-12 sm:py-16"
        >
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
            <h2
              id="related-products-heading"
              className="mb-8 font-serif text-2xl font-medium text-wine sm:text-3xl"
            >
              También te puede gustar
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-96 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}
