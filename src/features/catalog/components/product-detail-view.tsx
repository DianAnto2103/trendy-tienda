"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShareProduct } from "./share-product";
import type { PublicProduct } from "@/features/catalog/queries";
import { storeCatalog } from "@/features/catalog/taxonomy";
import { ProductGallery } from "./product-gallery";
import { ProductAttributesPanel } from "./product-attributes-panel";
import { Price, PurchaseControls, useProductChoice, VariantOptions } from "./product-options";

export function ProductDetailView({ product }: { product: PublicProduct }) {
  const id = useSearchParams().get("variante");
  const choice = useProductChoice(product, id);
  const { image } = choice;
  const { category } = product;
  const isStore = product.store === "store";
  const query = new URLSearchParams();
  if (product.store) query.set("tienda", product.store);
  if (category?.slug === "sets") query.set("coleccion", "sets");
  else if (category && category.slug !== storeCatalog) query.set("categoria", category.slug);
  const details = choice.variant?.details ?? product;
  const body = details.description?.trim();
  const summary = details.short_description?.trim();

  return (
    <div className="bg-[var(--paper)] py-[var(--section-padding)]">
      <nav aria-label="Ruta de navegación" className="sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-3">
        <Link href={isStore ? "/store" : "/maquillaje"}>{isStore ? "Trendy Store" : "Trendy Collection"}</Link>
        <Link href={query.size ? `/catalogo?${query}` : "/catalogo"}>{category?.name || "Catálogo"}</Link>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="trendy-width grid gap-y-[25px] min-[750px]:grid-cols-2 min-[990px]:grid-cols-[65%_35%]">
        <ProductGallery key={choice.variant?.id ?? image} image={image}
          name={choice.variant?.tone ? `${product.name} · ${choice.variant.name}` : product.name}
          photos={choice.variant?.gallery ?? product.images} />
        <div className="w-full min-w-0 self-start min-[750px]:pl-10">
          {product.vendor && <p className="text-[10px] uppercase leading-[1.2] tracking-[1.3px] text-ink-muted">{product.vendor}</p>}
          <h1 className="trendy-title mb-[15px]">{product.name}</h1>
          <Price choice={choice} />
          <p className="text-[10px] leading-[1.7] tracking-[.7px] text-ink-muted min-[750px]:text-xs min-[750px]:leading-[1.7]">
            Consulta los <a href="https://trendy-collection-1mk859qi.myshopify.com/policies/shipping-policy" target="_blank" rel="noopener noreferrer" className="text-wine underline underline-offset-2">gastos de envío</a> y las modalidades de entrega disponibles.
          </p>
          <VariantOptions choice={choice} onChange={(variantId) => {
            const url = new URL(window.location.href);
            url.searchParams.set("variante", variantId);
            window.history.replaceState(null, "", url);
          }} />
          <PurchaseControls key={`purchase-${choice.variant?.id}`} choice={choice} />
          {product.snapshot && <p className="mt-3 text-sm text-ink-muted">Vista previa del catálogo. Los precios y la disponibilidad pueden cambiar.</p>}
          {(body || summary) && (
            <section aria-label="Detalles del producto" className="mt-[25px] space-y-4 text-[15px] leading-[1.8] text-ink-muted [overflow-wrap:anywhere] min-[750px]:text-base min-[750px]:leading-[1.8]">
              {summary && !body?.startsWith(summary) && <p>{summary}</p>}
              {body?.split(/\n(?=[^•\n])/).map((paragraph, i) => {
                const [text, ...bullets] = paragraph.split("\n• ");
                return (
                  <div key={i}>
                    <p className="whitespace-pre-line">{text}</p>
                    {bullets.length > 0 && <ul className="mt-4 list-disc pl-5">{bullets.map((point, j) => <li key={j}>{point}</li>)}</ul>}
                  </div>
                );
              })}
            </section>
          )}
          <ProductAttributesPanel key={`attributes-${choice.variant?.id}`} attributes={details.attributes} />
          <ShareProduct key={`share-${choice.variant?.id}`} />
        </div>
      </div>
    </div>
  );
}
