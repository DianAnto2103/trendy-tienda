"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { PublicProduct } from "@/features/catalog/queries";
import { storeCatalog } from "@/features/catalog/taxonomy";
import { productHref } from "@/features/catalog/utils";
import { ProductGallery } from "./product-gallery";
import { ProductAttributesPanel } from "./product-attributes-panel";
import { Price, PurchaseControls, useProductChoice, VariantOptions } from "./product-options";

export function ProductDetailView({ product }: { product: PublicProduct }) {
  const id = useSearchParams().get("variante");
  const choice = useProductChoice(product, id);
  const { image, original } = choice;
  const { category } = product;
  const isStore = product.store === "store";
  const query = new URLSearchParams();
  if (product.store) query.set("tienda", product.store);
  if (category?.slug === "sets") query.set("coleccion", "sets");
  else if (category && category.slug !== storeCatalog) query.set("categoria", category.slug);
  const body = product.description?.trim();
  const summary = product.short_description?.trim();

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-12 pt-5 sm:px-6 sm:py-10 lg:px-10">
      <nav aria-label="Ruta de navegación" className="mb-5 flex items-center gap-1.5 text-xs text-ink-muted sm:mb-8">
        <Link className="shrink-0 hover:underline" href={isStore ? "/store" : "/maquillaje"}>
          {isStore ? "Trendy Store" : "Trendy Collection"}
        </Link>
        <ChevronRight aria-hidden className="size-3.5 shrink-0" />
        <Link className="max-w-[38%] shrink-0 truncate hover:underline" href={query.size ? `/catalogo?${query}` : "/catalogo"}>{category?.name || "Catálogo"}</Link>
        <ChevronRight aria-hidden className="size-3.5 shrink-0" />
        <span aria-current="page" className="truncate">{product.name}</span>
      </nav>
      <div className="grid gap-6 md:grid-cols-2 md:gap-10 xl:gap-20">
        <ProductGallery key={choice.variant?.id ?? image} image={image} name={choice.variant?.tone ? `${product.name} · ${choice.variant.name}` : product.name} photos={choice.variant?.gallery ?? product.images} />
        <div className="w-full min-w-0 max-w-xl self-start lg:pt-5">
          {product.vendor ? (
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-wine">{product.vendor}</p>
          ) : null}
          <h1 className="mt-2 text-balance text-[28px] font-semibold leading-tight tracking-[.02em] text-[#121212] sm:text-4xl lg:text-[40px]">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-b pb-5">
            <Price choice={choice} />
            {original ? <span className="rounded-sm bg-blush px-2 py-1 text-xs font-semibold text-wine">−{Math.round((1 - choice.price / original) * 100)}%</span> : null}
          </div>
          {summary && !body?.startsWith(summary) ? <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{summary}</p> : null}
          <VariantOptions choice={choice} onChange={(variantId) => window.history.replaceState(null, "", productHref(product.slug, variantId))} />
          <PurchaseControls key={choice.variant?.id} choice={choice} />
          {product.snapshot ? (
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">Vista previa del catálogo. Los precios y la disponibilidad pueden cambiar.</p>
          ) : null}
          {body ? (
            <section className="mt-7 border-t pt-6">
              <h2 className="font-serif text-xl text-wine">Detalles del producto</h2>
              <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-ink-muted">{body}</p>
            </section>
          ) : null}
          <ProductAttributesPanel attributes={product.attributes} />
        </div>
      </div>
    </div>
  );
}
