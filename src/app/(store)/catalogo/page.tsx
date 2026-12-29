import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { ProductCard } from "@/features/catalog/components/product-card";
import {
  getPublicCatalog,
  getPublicCategories,
} from "@/features/catalog/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Explora todo el catálogo de maquillaje, rostro, labios, ojos y cuidado en Trendy.",
};

interface CatalogPageProps {
  searchParams: Promise<{
    categoria?: string;
    q?: string;
    orden?: string;
  }>;
}

type SortOption = "featured" | "price-asc" | "price-desc" | "newest";

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "featured", label: "Destacados" },
  { value: "newest", label: "Más recientes" },
  { value: "price-asc", label: "Menor precio" },
  { value: "price-desc", label: "Mayor precio" },
];

function buildCatalogHref(params: {
  categoria?: string;
  q?: string;
  orden?: string;
}): string {
  const sp = new URLSearchParams();
  if (params.categoria) sp.set("categoria", params.categoria);
  if (params.q) sp.set("q", params.q);
  if (params.orden && params.orden !== "featured") sp.set("orden", params.orden);
  const qs = sp.toString();
  return qs ? `/catalogo?${qs}` : "/catalogo";
}

async function CatalogContent({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string; q?: string; orden?: string }>;
}) {
  const params = await searchParams;
  const activeCategory = params.categoria?.trim() || undefined;
  const activeQuery = params.q?.trim() || undefined;
  const activeSort: SortOption = SORT_OPTIONS.some(
    (s) => s.value === params.orden
  )
    ? (params.orden as SortOption)
    : "featured";

  const [categories, products] = await Promise.all([
    getPublicCategories(),
    getPublicCatalog({
      categorySlug: activeCategory,
      query: activeQuery,
      sort: activeSort,
    }),
  ]);

  const selectedCategoryObj = categories.find(
    (c) => c.slug.toLowerCase() === activeCategory?.toLowerCase()
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
      {/* Encabezado */}
      <div className="border-b border-border pb-6">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-rose">
          Tienda Trendy
        </p>
        <h1 className="mt-1.5 font-serif text-3xl font-medium text-wine sm:text-4xl">
          {selectedCategoryObj ? selectedCategoryObj.name : "Todo el catálogo"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          {selectedCategoryObj?.description ||
            "Elige tus tonos favoritos directamente desde las tarjetas o haz clic en cualquier producto para abrir su ficha completa."}
        </p>
      </div>

      {/* Filtros por categoría + buscador + orden */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildCatalogHref({ q: activeQuery, orden: activeSort })}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              !activeCategory
                ? "border-wine bg-wine text-primary-foreground"
                : "border-border bg-white text-ink hover:bg-blush hover:text-wine"
            )}
          >
            Todos
          </Link>
          {categories.map((cat) => {
            const isSelected =
              cat.slug.toLowerCase() === activeCategory?.toLowerCase();
            return (
              <Link
                key={cat.id}
                href={buildCatalogHref({
                  categoria: cat.slug,
                  q: activeQuery,
                  orden: activeSort,
                })}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  isSelected
                    ? "border-wine bg-wine text-primary-foreground"
                    : "border-border bg-white text-ink hover:bg-blush hover:text-wine"
                )}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form action="/catalogo" method="GET" className="relative flex-1 sm:w-64">
            {activeCategory ? (
              <input type="hidden" name="categoria" value={activeCategory} />
            ) : null}
            {activeSort !== "featured" ? (
              <input type="hidden" name="orden" value={activeSort} />
            ) : null}
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.7}
            />
            <input
              type="search"
              name="q"
              defaultValue={activeQuery ?? ""}
              placeholder="Buscar producto o tono..."
              aria-label="Buscar en catálogo"
              className="h-10 w-full rounded-md border border-input bg-white pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </form>

          <div className="flex items-center gap-1.5">
            {SORT_OPTIONS.map((opt) => (
              <Link
                key={opt.value}
                href={buildCatalogHref({
                  categoria: activeCategory,
                  q: activeQuery,
                  orden: opt.value,
                })}
                className={cn(
                  "rounded-md border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap",
                  activeSort === opt.value
                    ? "border-wine bg-blush text-wine"
                    : "border-border bg-white text-ink-muted hover:text-wine"
                )}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Contador */}
      <div className="mt-5 flex items-center justify-between text-xs text-ink-muted">
        <span>
          {products.length}{" "}
          {products.length === 1 ? "producto encontrado" : "productos encontrados"}
          {activeQuery ? ` para “${activeQuery}”` : ""}
        </span>
        {activeCategory || activeQuery ? (
          <Link href="/catalogo" className="font-medium text-wine hover:underline">
            Limpiar filtros
          </Link>
        ) : null}
      </div>

      {/* Grid de productos */}
      {products.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border bg-nude/40 px-6 py-14 text-center">
          <p className="font-serif text-xl font-medium text-wine">
            No encontramos productos con esos filtros
          </p>
          <p className="mt-1.5 text-sm text-ink-muted">
            Prueba otra categoría, cambia tu búsqueda o agrega productos activos desde
            el panel de administrador.
          </p>
          <Link
            href="/catalogo"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-wine px-5 text-xs font-medium uppercase tracking-[0.12em] text-primary-foreground hover:bg-wine-hover"
          >
            Ver todo el catálogo
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-11">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CatalogPage({ searchParams }: CatalogPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-80 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <CatalogContent searchParams={searchParams} />
    </Suspense>
  );
}
