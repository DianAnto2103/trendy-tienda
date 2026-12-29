import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getPublicCatalog, getPublicCategories } from "@/features/catalog/queries";
import { cn } from "@/lib/utils";

type StorefrontProps = { store: "collection" | "store" };

async function StoreSelection({ store }: StorefrontProps) {
  const [products, categories] = await Promise.all([
    getPublicCatalog({ store }),
    getPublicCategories(),
  ]);
  const catalog = `/catalogo?tienda=${store}`;
  const beauty = store === "collection";
  const available = products.filter((product) => product.variants.some((v) => v.stock_quantity > 0));
  const tiles = categories.flatMap((category) => {
    if (category.store !== store) return [];
    const cover = [...available, ...products].find((item) => item.category_id === category.id);
    return cover ? [{ ...category, image: cover.imageUrl }] : [];
  });

  if (!tiles.length && !products.length) {
    return (
      <div className="py-14 text-center">
        <p>Pronto encontrarás más productos en esta tienda.</p>
        <Link className="mt-4 inline-block text-wine underline" href="/catalogo">Ver todo el catálogo</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 pb-14 pt-6 sm:space-y-16 sm:px-7 sm:py-14 lg:px-12">
      {tiles.length > 0 && (
        <section aria-label="Categorías">
          <h2 className="mb-6 text-center font-serif text-3xl font-medium tracking-tight text-wine sm:mb-9 sm:text-4xl">Compra por categoría</h2>
          <div className={cn("grid gap-x-3 gap-y-6 sm:gap-x-5", beauty ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8" : "grid-cols-3")}>
            {tiles.map((tile) => (
              <Link key={tile.id} href={`${catalog}&categoria=${tile.slug}`} className="group text-center text-sm font-medium text-ink hover:text-wine sm:text-base">
                <div className={cn("relative mx-auto mb-3 overflow-hidden bg-nude", beauty ? "aspect-square w-4/5 rounded-full sm:w-full" : "aspect-square sm:aspect-[4/3]")}>
                  <Image
                    src={tile.image}
                    alt=""
                    fill
                    unoptimized={tile.image.startsWith("http")}
                    sizes={beauty ? "(max-width: 640px) 40vw, (max-width: 1024px) 23vw, 160px" : "(max-width: 1440px) 32vw, 430px"}
                    className="object-contain mix-blend-multiply transition-transform duration-500 motion-safe:group-hover:scale-110"
                  />
                </div>
                {tile.name}
              </Link>
            ))}
          </div>
        </section>
      )}
      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-t pt-9 sm:mb-9 sm:pt-12">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-wine sm:text-4xl">
            {beauty ? "Favoritos de belleza" : "Selección de Trendy Store"}
          </h2>
          <Link href={catalog} className="inline-flex items-center gap-2 text-sm font-medium text-wine hover:underline">
            Ver todos los productos <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4 lg:gap-6">
          {(available.length ? available : products).slice(0, 4).map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function Storefront({ store }: StorefrontProps) {
  return (
    <Suspense fallback={<p role="status" className="p-14 text-center text-wine">Cargando selección…</p>}>
      <StoreSelection store={store} />
    </Suspense>
  );
}
