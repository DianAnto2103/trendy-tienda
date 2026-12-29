"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, ShoppingBag, X } from "lucide-react";
import type { PublicProduct } from "@/features/catalog/queries";
import { cn } from "@/lib/utils";
import { Price, PurchaseControls, useProductChoice, VariantOptions } from "./product-options";

export function ProductCard({ product }: { product: PublicProduct }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const choice = useProductChoice(product, selected);
  const { image, href, original, price, variant } = choice;
  const soldOut = !product.variants.some((item) => item.stock_quantity > 0);
  const discount = original ? Math.round((1 - price / original) * 100) : 0;
  const swatches = product.variants.length > 1 && product.variants.every((item) => item.shade_hex);
  const more = product.variants.length - 4;
  const brand = product.vendor || product.category?.name;
  const modal = () => dialog.current?.showModal();
  const close = () => dialog.current?.close();

  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-nude/55">
        <Link href={href} aria-label={product.name} className="absolute inset-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-wine">
          <Image
            src={image}
            alt={product.name}
            fill
            unoptimized={image.startsWith("http")}
            sizes="(max-width: 767px) 47vw, (max-width: 1023px) 31vw, (max-width: 1440px) 24vw, 320px"
            className="object-contain mix-blend-multiply transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.04]"
          />
        </Link>
        {soldOut || discount > 0 ? (
          <span className={cn("pointer-events-none absolute left-2 top-2 rounded-sm px-2 py-1 text-[11px] font-semibold sm:left-3 sm:top-3", soldOut ? "bg-white text-ink-muted" : "bg-wine text-white")}>
            {soldOut ? "Agotado" : `−${discount}%`}
          </span>
        ) : null}
        <button
          type="button"
          onClick={modal}
          aria-haspopup="dialog"
          aria-label={`Vista rápida de ${product.name}`}
          className="absolute bottom-2 right-2 flex size-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-white/95 text-xs font-medium text-wine shadow-sm transition hover:bg-wine hover:text-white md:bottom-4 md:left-1/2 md:w-auto md:-translate-x-1/2 md:whitespace-nowrap md:rounded-md md:px-5 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 pointer-coarse:opacity-100"
        >
          <Eye className="size-4" strokeWidth={1.7} /><span className="hidden md:inline">Vista rápida</span>
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col">
        {brand && <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-wine">{brand}</p>}
        <h3 className="mt-1">
          <Link href={href} className="line-clamp-2 text-sm font-medium leading-snug text-ink hover:underline sm:text-base">{product.name}</Link>
        </h3>
        {swatches ? (
          <div className="mt-2 flex flex-wrap items-center gap-0.5">
            {product.variants.slice(0, 4).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`${option.name}${option.stock_quantity ? "" : ", agotado"}`}
                aria-pressed={variant?.id === option.id}
                title={option.name}
                onClick={() => { choice.setError(null); setSelected(option.id); }}
                className={cn("grid size-7 cursor-pointer place-items-center rounded-full border hover:border-ink-muted", option.id === variant?.id ? "border-wine" : "border-transparent")}
              >
                <span className={cn("size-5 rounded-full border border-black/10", !option.stock_quantity && "opacity-40")} style={{ backgroundColor: option.shade_hex ?? undefined }} />
              </button>
            ))}
            {more > 0 && <button type="button" className="h-8 cursor-pointer px-1 text-xs font-medium text-wine" onClick={modal} aria-label="Ver todas las opciones">+{more}</button>}
          </div>
        ) : product.variants.length > 1 ? (
          <button type="button" className="mt-2 w-fit max-w-full cursor-pointer truncate text-left text-xs text-ink-muted hover:underline" onClick={modal}>
            {product.variants.length} opciones
          </button>
        ) : null}
        <div className="mt-auto pt-2">
          <Price choice={choice} compact />
          <button
            type="button"
            disabled={soldOut || (product.variants.length < 2 && !choice.canAdd)}
            className="mt-3 flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-wine/35 px-1 text-xs font-medium text-wine transition-colors hover:bg-blush disabled:cursor-not-allowed disabled:border-border disabled:text-ink-muted sm:text-sm"
            onClick={() => {
              if (product.variants.length > 1 && (!selected || !choice.canAdd)) modal();
              else choice.add(1);
            }}
          >
            <ShoppingBag className="size-4 shrink-0" strokeWidth={1.6} />
            {soldOut ? "Agotado" : product.variants.length > 1 && (!selected || !choice.canAdd)
              ? "Elegir opción" : choice.buttonText}
          </button>
          {choice.error && <p className="mt-2 text-xs text-destructive" role="alert">{choice.error}</p>}
        </div>
      </div>

      <dialog
        ref={dialog}
        aria-label={`Vista rápida de ${product.name}`}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,800px)] max-w-none overflow-y-auto overscroll-contain rounded-lg bg-white text-ink shadow-xl backdrop:bg-ink/50"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      >
        <div className="relative grid min-w-0 md:grid-cols-2">
          <button type="button" className="absolute right-3 top-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-wine shadow-sm" onClick={close} aria-label="Cerrar vista rápida"><X className="size-5" /></button>
          <div className="relative h-[30dvh] bg-nude/50 md:h-full md:min-h-96">
            <Image src={image} alt={product.name} fill unoptimized={image.startsWith("http")} sizes="400px" className="object-contain mix-blend-multiply" />
          </div>
          <div className="min-w-0 p-5 sm:p-7">
            {brand && <p className="mb-2 pr-8 text-xs font-semibold uppercase tracking-widest text-wine">{brand}</p>}
            <h2 className="mb-3 font-serif text-2xl text-wine">{product.name}</h2>
            <Price choice={choice} />
            <VariantOptions choice={choice} onChange={setSelected} />
            <PurchaseControls key={variant?.id} choice={choice} onAdded={close} />
            <Link href={href} onClick={close} className="mt-4 block text-center text-sm font-medium text-wine underline underline-offset-4">Ver ficha completa</Link>
          </div>
        </div>
      </dialog>
    </article>
  );
}
