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
      `Descubre ${product.name} en Trendy.`,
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
          className="bg-white py-[var(--section-padding)]"
        >
          <div className="trendy-width">
            <h2
              id="related-products-heading"
              className="mb-[30px] text-xl font-semibold leading-[1.3] min-[750px]:text-2xl"
            >
              También te puede gustar
            </h2>
            <div className="trendy-grid">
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
