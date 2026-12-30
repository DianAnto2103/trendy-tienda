import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CatalogControls } from "@/features/catalog/components/catalog-controls";
import { ProductCard } from "@/features/catalog/components/product-card";
import { displayPrice, getCatalogRows, getPublicCategories } from "@/features/catalog/queries";
import { storefrontCategories, inCategory } from "@/features/catalog/taxonomy";
import { defaultVariant } from "@/features/catalog/utils";
import { groupProducts } from "@/features/catalog/variant-groups";
import { cn } from "@/lib/utils";
import catalogOrder from "@/data/catalog-order.json";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Descubre los productos de Trendy Collection y Trendy Store.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const COLLECTIONS = new Map([
  ["sale", "SALE"],
  ["50-off", "50% OFF"],
  ["best-sellers", "Best Sellers"],
  ["nuevos-productos", "Nuevos productos"],
  ["sets", "SETS"],
]);
const PAGE_SIZE = 16;

// Orden editorial de Shopify por sección. Las demás referencias conservan el orden de Supabase.
const sections = new Map(Object.entries(catalogOrder));
const descriptions = new Map([
  ["baby-kids", "Cuidado y protección para los más pequeños."],
  ["labios", "Labiales, glosses y tratamientos para labios en tus tonos favoritos."],
  ["rostro", "Rubores, polvos e iluminadores para el rostro."],
  ["ojos", "Máscaras de pestañas y herramientas para realzar tu mirada."],
  ["skincare", "Cuidado facial para complementar tu rutina diaria."],
  ["fragancias", "Perfumes y brumas para el cuerpo y el cabello."],
  ["especiales", "Ediciones especiales y productos de temporada."],
  ["salud-y-cuidado-personal", "Higiene, cuidado personal y bienestar."],
  ["juguetes", "Juguetes sensoriales y squishies."],
  ["ropa-y-calzado", "Ropa y calzado para todos los días."],
  ["sale", "Descubre tus productos favoritos a precios especiales."],
  ["50-off", "Productos seleccionados con un 50% de descuento."],
  ["sets", "Descubre nuestros sets y combos de belleza."],
  ["best-sellers", "Los favoritos de Trendy Collection."],
  ["nuevos-productos", "¡Recién llegados a Trendy!"],
  ["collection", "Maquillaje, skincare y fragancias de Trendy Collection."],
  ["store", "Todos los productos de Trendy Store."],
]);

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

  const [allCategories, matching] = await Promise.all([
    getPublicCategories(),
    getCatalogRows({ store, collection, query, sort }),
  ]);

  const products = categorySlug ? matching.filter((product) => inCategory(product, categorySlug)) : matching;
  const categories = storefrontCategories
    .filter((item) => allCategories.some((cat) => cat.slug === item.slug) || item.slug === "baby-kids")
    .map(({ slug, name, store }) => ({
      slug, name, store,
      matches: !collection || slug === categorySlug || matching.some((p) => inCategory(p, slug)),
    }));
  const category = categories.find((item) => item.slug === categorySlug) ?? allCategories.find((item) => item.slug === categorySlug);
  const shop = store === "store" ? "Trendy Store" : store === "collection" ? "Trendy Collection" : "Trendy";
  const section = collection && COLLECTIONS.get(collection);
  const heading = query ? `Resultados para “${query}”` : category?.name || section || (store ? `Catálogo ${shop}` : "Todo el catálogo");
  const description = !query && descriptions.get(categorySlug || collection || store || "");
  const min = cents(params.get("desde")) ?? 0;
  const max = cents(params.get("hasta")) ?? Infinity;
  const availability = params.get("disponibilidad");
  const priced = groupProducts(products.filter((product) => {
    const variant = defaultVariant(product.variants);
    const price = variant?.price_cents ?? product.base_price_cents;
    return price >= Math.min(min, max) && price <= Math.max(min, max);
  }));
  const available = (product: (typeof priced)[number]) => (defaultVariant(product.variants)?.stock_quantity ?? 0) > 0;
  const inStock = priced.filter(available).length;
  const results = priced.filter((product) => {
    if (availability === "disponible") return available(product);
    if (availability === "agotado") return !available(product);
    return true;
  });
  if (!order || order === "featured" || order === "best-selling") {
    const list = categorySlug || collection || (store === "collection" && order === "best-selling" ? "collection-best-selling" : store);
    const slugs = list && sections.get(list);
    if (slugs) {
      const rank = new Map(slugs.map((slug, i) => [slug, i]));
      results.sort((a, b) => (rank.get(a.slug) ?? rank.size) - (rank.get(b.slug) ?? rank.size));
    }
  }
  if (order === "price-asc" || order === "price-desc") {
    results.sort((a, b) => (order === "price-asc" ? 1 : -1) * (displayPrice(a) - displayPrice(b)));
  }
  if (order === "oldest") {
    results.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  }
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
    <div className="trendy-width scroll-mt-24 pb-[var(--section-padding)] pt-[25px]">
      <nav aria-label="Ruta de navegación" className="sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-2">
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
      <div className="mb-[42px] min-[750px]:mb-14">
        <h1 className="trendy-title">{heading}</h1>
        {description && <p className="mt-[25px] text-base leading-[1.5] text-ink-muted min-[750px]:max-w-2/3 min-[750px]:text-lg">{description}</p>}
      </div>

      <CatalogControls key={params.toString()} count={results.length} stock={[inStock, priced.length - inStock]} categories={categories} />

      {!results.length ? (
        <div className="rounded-md bg-blush/50 px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-wine">No encontramos coincidencias</h2>
          <p className="mt-2 text-sm text-ink-muted">Prueba con otra palabra o amplía los filtros.</p>
          <Link href={baseHref} className="mt-6 inline-block rounded-md bg-wine px-5 py-3 text-sm font-medium text-white hover:bg-wine-hover">Limpiar filtros</Link>
        </div>
      ) : (
        <div className="trendy-grid">
          {results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((product) => (
            <ProductCard key={product.initialVariantId ?? product.id} product={product} />
          ))}
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas del catálogo" className="mt-10 flex items-center justify-center gap-1">
          {page > 1 && <Link className="grid size-11 place-items-center text-ink" href={pageLink(page - 1)} aria-label="Página anterior"><ChevronLeft className="size-5" /></Link>}
          {Array.from({ length: Math.min(5, pages) }, (_, i) => Math.max(1, Math.min(page - 2, pages - 4)) + i).map((n) => (
            <Link key={n} href={pageLink(n)} aria-current={page === n ? "page" : undefined} aria-label={`Página ${n}`} className={cn("grid size-11 place-items-center text-sm hover:underline underline-offset-[9px]", page === n ? "underline text-ink" : "text-ink-muted")}>{n}</Link>
          ))}
          {page < pages && <Link className="grid size-11 place-items-center text-ink" href={pageLink(page + 1)} aria-label="Página siguiente"><ChevronRight className="size-5" /></Link>}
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
