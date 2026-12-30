"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, ShoppingBag, X } from "lucide-react";
import type { PublicProduct } from "@/features/catalog/queries";
import { missingPhoto } from "@/features/catalog/product-media";
import { cn } from "@/lib/utils";
import { Price, PurchaseControls, useProductChoice, VariantOptions } from "./product-options";

export function ProductCard({ product }: { product: PublicProduct }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const choice = useProductChoice(product, selected);
  const { image, href, original, variant } = choice;
  const soldOut = !product.variants.some((item) => item.stock_quantity > 0);
  const label = variant?.tone ? `${product.name} · ${variant.name}` : product.name;
  const gallery = variant?.gallery ?? product.images;
  const alternate = gallery?.find((url) => url !== image && url !== missingPhoto);
  const brand = product.vendor;
  const modal = () => { choice.setError(null); dialog.current?.showModal(); };
  const close = () => dialog.current?.close();

  return (
    <article className="group relative flex min-w-0 flex-col">
      <div className="relative aspect-square w-full overflow-hidden bg-[#f5f5f5]">
        <Link href={href} aria-label={product.name} className="absolute inset-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-wine">
          <Image
            src={image}
            alt={label}
            fill
            unoptimized={image.startsWith("http")}
            sizes="(max-width: 767px) 47vw, (max-width: 1023px) 31vw, (max-width: 1440px) 24vw, 320px"
            className="object-contain transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
          />
          {alternate && (
            <Image src={alternate} alt="" fill unoptimized={alternate.startsWith("http")} sizes="(max-width: 989px) 47vw, 320px"
              className="bg-[#f5f5f5] object-contain opacity-0 transition-opacity duration-500 hover:opacity-100 motion-reduce:transition-none" />
          )}
        </Link>
        {soldOut || original ? (
          <span className={cn("pointer-events-none absolute bottom-[10px] left-[10px] rounded-full px-[13px] py-[6px] text-xs leading-none tracking-[1px] text-white", soldOut ? "bg-[#555]" : "bg-ink")}>
            {soldOut ? "Agotado" : "Oferta"}
          </span>
        ) : null}
        <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100">
          <button type="button" onClick={modal} aria-haspopup="dialog" aria-label={`Vista rápida de ${product.name}`}
            className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/95 text-wine hover:bg-wine hover:text-white">
            <Eye className="size-[18px]" strokeWidth={1.5} />
          </button>
          {!soldOut && product.variants.length === 1 && (
            <button type="button" onClick={() => { if (!choice.add(1)) dialog.current?.showModal(); }}
              aria-label={`Agregar ${product.name} al carrito`} disabled={!choice.canAdd}
              className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/95 text-wine hover:bg-wine hover:text-white disabled:opacity-50">
              <ShoppingBag className="size-[18px]" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      <div className="py-[13px] min-[750px]:py-[17px]">
        <h3 className="text-xs font-semibold leading-[1.3] text-ink min-[750px]:text-[13px]">
          <Link href={href} className="break-words underline-offset-[3px] group-hover:underline">{product.name}</Link>
        </h3>
        {selected && variant && <p className="mt-1 text-xs text-ink-muted">{variant.name}</p>}
        <div className="mt-[7px]"><Price choice={choice} compact /></div>
      </div>

      <dialog
        ref={dialog}
        aria-label={`Vista rápida de ${product.name}`}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,800px)] max-w-none overflow-y-auto overscroll-contain bg-[var(--paper)] text-ink shadow-xl backdrop:bg-ink/50"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      >
        <div className="relative grid min-w-0 md:grid-cols-2">
          <button type="button" className="absolute right-3 top-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-wine shadow-sm" onClick={close} aria-label="Cerrar vista rápida"><X className="size-5" /></button>
          <div className="relative h-[30dvh] bg-[#f5f5f5] md:h-full md:min-h-96">
            <Image src={image} alt={label} fill unoptimized={image.startsWith("http")} sizes="400px" className="object-contain" />
          </div>
          <div className="min-w-0 p-5 sm:p-7">
            {brand && <p className="mb-2 pr-8 text-xs font-semibold uppercase tracking-widest text-wine">{brand}</p>}
            <h2 className="mb-3 pr-6 text-xl font-semibold text-ink">{product.name}</h2>
            <Price choice={choice} />
            <VariantOptions choice={choice} onChange={setSelected} thumbnails />
            <PurchaseControls key={variant?.id} choice={choice} onAdded={close} />
            <Link href={href} onClick={close} className="mt-4 block text-center text-sm font-medium text-wine underline underline-offset-4">Ver ficha completa</Link>
          </div>
        </div>
      </dialog>
    </article>
  );
}
