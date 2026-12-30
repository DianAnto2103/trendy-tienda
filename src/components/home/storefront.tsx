import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getPublicCatalog } from "@/features/catalog/queries";
import { storefrontCategories, type Store } from "@/features/catalog/taxonomy";
import { CategoryShelf } from "./category-shelf";

const sections = [
  {
    title: "Descubre más en Trendy",
    items: [
      ["Catálogo Trendy Collection", "", "rubor-y-labial-cooling-water-jelly-milk-chill-red"],
      ["SETS", "sets", "laneige-glassy-lip-minis"],
      ["Best Sellers", "best-sellers", "patrick-ta-major-headlines-double-take-creme-powder-blush-duo"],
    ],
  },
  {
    title: "¡Nuestras Ofertas!",
    items: [
      ["SALE", "sale", "rubor-y-labial-cooling-water-jelly-milk-chill-red"],
      ["50% OFF", "50-off", "elf-camo-blush"],
    ],
  },
] as const;

function CollectionLinks() {
  return sections.map(({ title, items }) => (
    <section key={title} className="py-[27px] md:py-9">
      <h2 className="mb-6 text-[30px] font-bold leading-tight tracking-[.02em] md:mb-[30px] md:text-[40px]">{title}</h2>
      <div className="grid gap-5 min-[990px]:grid-cols-2 min-[990px]:gap-7">
        {items.map(([name, slug, photo]) => (
          <Link
            className="group relative block aspect-square overflow-hidden bg-[#f5f5f5]"
            key={name}
            href={`/catalogo?tienda=collection${slug ? "&coleccion=" + slug : ""}`}
          >
            <Image src={`/images/catalog/${photo}.jpg`} alt="" fill sizes="(max-width: 989px) 100vw, (max-width: 1600px) 48vw, 736px" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
            <h3 className="absolute inset-x-0 top-0 p-[22px] text-[clamp(22px,2.5vw,32px)] font-extrabold leading-tight text-[#852c42] [text-shadow:0_1px_8px_white]">
              {name} <ArrowRight className="inline size-5 transition-transform group-hover:translate-x-1" aria-hidden />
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
    <section aria-label="Productos de Trendy Store" className="py-9">
      <div className="grid grid-cols-2 gap-4 min-[990px]:grid-cols-4 min-[990px]:gap-7">
        {products.map((product) => <ProductCard product={product} key={product.id} />)}
      </div>
      <div className="mt-8 text-center">
        <Link href="/catalogo?tienda=store" className="inline-block bg-[#121212] px-8 py-3 text-[15px] tracking-wider text-white hover:bg-wine">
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
    <div className="mx-auto max-w-[1600px] px-[15px] pb-10 text-[#121212] min-[750px]:px-[50px]">
      {beauty && <CollectionLinks />}
      <section aria-label="Categorías" className="py-[27px] min-[750px]:py-9">
        <h2 className="mb-5 mt-[18px] text-xl font-bold leading-[1.3] tracking-[.025em] min-[750px]:mb-[30px] min-[750px]:text-2xl">Categorías</h2>
        <CategoryShelf categories={categories} carousel={beauty} />
      </section>
      {!beauty && (
        <Suspense fallback={<p role="status" className="py-5 text-sm">Cargando productos…</p>}>
          <StoreProducts />
        </Suspense>
      )}
    </div>
  );
}
