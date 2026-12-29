import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CatalogControls } from "@/features/catalog/components/catalog-controls";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getPublicCatalog, getPublicCategories } from "@/features/catalog/queries";
import { defaultVariant } from "@/features/catalog/utils";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Descubre los productos de Trendy Collection y Trendy Store.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const COLLECTIONS = new Map([
  ["sale", "Ofertas"],
  ["50-off", "50% OFF"],
  ["best-sellers", "Best Sellers"],
  ["nuevos-productos", "Nuevos productos"],
  ["sets", "Sets"],
]);
const PAGE_SIZE = 16;

function cents(value: string | null) {
  return value && /^\d+(?:\.\d{1,2})?$/.test(value)
    ? Math.round(Number(value) * 100)
    : undefined;
}

async function CatalogContent({ searchParams }: Props) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first?.trim()) params.set(key, first.trim());
  }
  const line = params.get("tienda");
  const store = line === "store" || line === "collection" ? line : undefined;
  const categorySlug = params.get("categoria") || undefined;
  const collection = params.get("coleccion") || undefined;
  const query = params.get("q") || undefined;
  const order = params.get("orden");
  const sort = order === "price-asc" || order === "price-desc" || order === "newest" ? order : "featured";

  const [allCategories, products] = await Promise.all([
    getPublicCategories(),
    getPublicCatalog({ store, categorySlug, collection, query, sort }),
  ]);

  const categories = allCategories
    .filter((cat) => !store || !cat.store || cat.store === store)
    .map(({ slug, name }) => ({ slug, name }));
  const category = categories.find((item) => item.slug === categorySlug);
  const shop = store === "store" ? "Trendy Store" : store === "collection" ? "Trendy Collection" : "Trendy";
  const section = collection && COLLECTIONS.get(collection);
  const heading = query ? `Resultados para “${query}”` : category?.name || section || "Todo el catálogo";
  const min = cents(params.get("desde")) ?? 0;
  const max = cents(params.get("hasta")) ?? Infinity;
  const availability = params.get("disponibilidad");
  const results = products.filter((product) => {
    const variant = defaultVariant(product.variants);
    const price = variant?.price_cents ?? product.base_price_cents;
    const available = (variant?.stock_quantity ?? 0) > 0;
    if (availability === "disponible" && !available) return false;
    if (availability === "agotado" && available) return false;
    return price >= Math.min(min, max) && price <= Math.max(min, max);
  });
  if (order === "name-asc" || order === "name-desc") {
    const direction = order === "name-asc" ? 1 : -1;
    results.sort((a, b) => direction * a.name.localeCompare(b.name, "es"));
  }

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(params.get("pagina") ?? "1", 10) || 1));
  const baseHref = store ? `/catalogo?tienda=${store}` : "/catalogo";

  function pageLink(n: number) {
    const link = new URLSearchParams(params);
    if (n <= 1) link.delete("pagina");
    else link.set("pagina", String(n));
    return link.size ? `/catalogo?${link}` : "/catalogo";
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-14 pt-6 sm:px-6 sm:pt-10 lg:px-12">
      <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Link className="hover:underline" href="/">Inicio</Link>
        {store ? <>
          <ChevronRight aria-hidden className="size-3.5" />
          <Link className="hover:underline" href={store === "store" ? "/store" : "/maquillaje"}>{shop}</Link>
        </> : null}
        <ChevronRight aria-hidden className="size-3.5" />
        <Link className="hover:underline" href={baseHref}>Catálogo</Link>
        {section ? <>
          <ChevronRight aria-hidden className="size-3.5" />
          <Link className="hover:underline" href={`${baseHref}${store ? "&" : "?"}coleccion=${collection}`}>{section}</Link>
        </> : null}
      </nav>
      <div className="mb-6 mt-5 flex flex-wrap items-end justify-between gap-3 sm:my-8">
        <h1 className="max-w-full break-words font-serif text-3xl font-medium tracking-tight text-wine sm:text-5xl">{heading}</h1>
        {store || collection || categorySlug || query ? (
          <Link className="text-sm font-medium text-wine underline decoration-wine/40 underline-offset-4 hover:decoration-wine" href="/catalogo">Ver todo el catálogo</Link>
        ) : null}
      </div>

      <CatalogControls key={params.toString()} count={results.length} categories={categories} />

      {!results.length ? (
        <div className="rounded-md bg-blush/50 px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-wine">No encontramos coincidencias</h2>
          <p className="mt-2 text-sm text-ink-muted">Prueba con otra palabra o amplía los filtros.</p>
          <Link href="/catalogo" className="mt-6 inline-block rounded-md bg-wine px-5 py-3 text-sm font-medium text-white hover:bg-wine-hover">Limpiar filtros</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-12">
          {results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas del catálogo" className="mt-12 flex items-center justify-center gap-1 border-t pt-6">
          {page > 1 && <Link className="grid size-10 place-items-center text-wine" href={pageLink(page - 1)} aria-label="Página anterior"><ChevronLeft className="size-5" /></Link>}
          {Array.from({ length: Math.min(5, pages) }, (_, i) => Math.max(1, Math.min(page - 2, pages - 4)) + i).map((n) => (
            <Link key={n} href={pageLink(n)} aria-current={page === n ? "page" : undefined} aria-label={`Página ${n}`} className={cn("grid size-10 place-items-center rounded-full text-sm", page === n ? "bg-wine text-white" : "text-wine hover:bg-blush")}>{n}</Link>
          ))}
          {page < pages && <Link className="grid size-10 place-items-center text-wine" href={pageLink(page + 1)} aria-label="Página siguiente"><ChevronRight className="size-5" /></Link>}
        </nav>
      ) : null}
    </div>
  );
}

export default function CatalogPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div role="status" className="mx-auto max-w-[1440px] animate-pulse p-12 text-center text-wine">Cargando catálogo…</div>}>
      <CatalogContent searchParams={searchParams} />
    </Suspense>
  );
}
