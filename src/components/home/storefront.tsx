import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getPublicCatalog } from "@/features/catalog/queries";
import { storefrontCategories, type Store } from "@/features/catalog/taxonomy";
import { ProductRequest } from "./product-request";
import { CategoryShelf } from "./category-shelf";

const sections = [
  {
    title: "Descubre más en Trendy",
    items: [
      ["Catálogo Trendy Collection", "", "catalogo"],
      ["SETS", "sets", "sets"],
      ["Best Sellers", "best-sellers", "favoritos"],
    ],
  },
  {
    title: "¡Nuestras Ofertas!",
    items: [
      ["SALE", "sale", "sale"],
      ["50% OFF", "50-off", "mitad"],
    ],
  },
] as const;

function CollectionLinks() {
  return sections.map(({ title, items }) => (
    <section key={title} className="py-[var(--section-padding)]">
      <h2 className="trendy-title mb-[30px]">{title}</h2>
      <div className="grid gap-x-[var(--grid-gap-x)] gap-y-[var(--grid-gap-y)] min-[990px]:grid-cols-2">
        {items.map(([name, slug, photo]) => (
          <Link
            className="group relative block aspect-square overflow-hidden bg-[#f5f5f5]"
            key={name}
            href={`/catalogo?tienda=collection${slug ? "&coleccion=" + slug : ""}`}
          >
            <Image src={`/images/shopify/secciones/${photo}.${photo === "mitad" ? "png" : "jpg"}`} alt="" fill sizes="(max-width: 989px) 100vw, (max-width: 1600px) 48vw, 736px" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.05]" />
            <h3 className="absolute inset-x-0 top-0 p-[22px] text-[22px] font-extrabold leading-[1.3] text-wine min-[750px]:text-[32px] group-hover:underline underline-offset-4">
              {name} <ArrowRight className="inline size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </h3>
          </Link>
        ))}
      </div>
    </section>
  ));
}

async function StoreProducts() {
  let products;
  try {
    products = await getPublicCatalog({ store: "store", limit: 4 });
  } catch {
    return <p role="status" className="p-5 text-sm">No pudimos cargar los productos. Intenta nuevamente más tarde.</p>;
  }
  return (
    <section aria-label="Productos de Trendy Store" className="pb-[var(--section-padding)] pt-[calc(var(--section-padding)+16px)]">
      <div className="trendy-grid">
        {products.map((product) => <ProductCard product={product} key={product.id} />)}
      </div>
      <div className="mt-6 text-center">
        <Link href="/catalogo?tienda=store" className="inline-flex min-h-[47px] items-center bg-wine px-[30px] text-[15px] tracking-[1px] text-white hover:ring-1 hover:ring-wine">
          Ver todo
        </Link>
      </div>
    </section>
  );
}

export function Storefront({ store }: { store: Store }) {
  const beauty = store === "collection";
  const categories = storefrontCategories.filter((category) => category.store === store);
  return (
    <div className="trendy-width">
      {beauty && <CollectionLinks />}
      <section aria-label="Categorías" className="py-[var(--section-padding)]">
        <h2 className="mb-[30px] text-xl font-semibold leading-[1.3] min-[750px]:text-2xl">Categorías</h2>
        <CategoryShelf categories={categories} carousel={beauty} />
      </section>
      {beauty && <ProductRequest />}
      {!beauty && (
        <Suspense fallback={<p role="status" className="py-5 text-sm">Cargando productos…</p>}>
          <StoreProducts />
        </Suspense>
      )}
    </div>
  );
}
