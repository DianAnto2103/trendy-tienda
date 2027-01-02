"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCartReview } from "@/features/cart/cart-context";
import { formatPen, productHref } from "@/features/catalog/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const actionClass = "inline-flex min-h-[47px] items-center justify-center bg-wine px-[30px] text-[15px] tracking-[1px] text-white hover:bg-wine-hover";
const countButton = "grid h-full w-[42px] cursor-pointer place-items-center hover:bg-blush disabled:cursor-not-allowed disabled:opacity-35";

export function CartPage() {
  const { ready, lines, totalItems, subtotalCents, availability, retryCheck, updateQuantity } = useCartReview();
  const verified = availability === "verified" || availability === "updated";
  const hasShortage = lines.some((item) => item.quantity > item.maxStock);
  const preview = !isSupabaseConfigured();

  if (ready && !lines.length) {
    return (
      <div className="trendy-width flex min-h-[45dvh] flex-col items-center justify-center py-16 text-center">
        <h1 className="trendy-title">Tu carrito está vacío</h1>
        <Link href="/catalogo" className={actionClass + " mt-7"}>Seguir comprando</Link>
      </div>
    );
  }

  return (
    <div className="trendy-width pb-16 pt-[var(--section-padding)]">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
        <h1 className="trendy-title">Tu carrito</h1>
        <Link href="/catalogo" className="text-sm underline underline-offset-4 hover:text-wine">Seguir comprando</Link>
      </div>
      <div className="grid grid-cols-[1fr_auto] border-b border-ink/15 pb-4 text-[11px] uppercase tracking-[1.3px] text-ink-muted min-[750px]:grid-cols-[1fr_210px_145px]">
        <span>Producto</span>
        <span className="hidden min-[750px]:block">Cantidad</span>
        <span className="text-right">Total</span>
      </div>
      <ul aria-label="Productos en tu carrito" aria-busy={!ready || availability === "checking"}
        className="divide-y divide-ink/10 border-b border-ink/15">
        {!ready || availability === "checking" ? (
          <li aria-hidden="true" className="flex items-start gap-5 py-6 motion-safe:animate-pulse min-[750px]:py-8">
            <div className="size-24 shrink-0 bg-ink/5 min-[750px]:size-[140px]" />
            <div className="w-full max-w-xs space-y-3">
              <div className="h-5 w-3/4 bg-ink/5" />
              <div className="h-4 w-1/2 bg-ink/5" />
            </div>
          </li>
        ) : lines.map((item) => {
          const href = productHref(item.productSlug, item.variantId);
          const variant = /^(Estándar|Default Title)$/i.test(item.variantName) ? "" : item.variantName;
          const label = [item.productName, variant].filter(Boolean).join(", ");
          const shortage = verified && item.quantity > item.maxStock;

          return (
            <li key={item.variantId} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-y-4 py-6 min-[750px]:grid-cols-[minmax(0,1fr)_210px_145px] min-[750px]:py-8">
              <div className="flex items-start gap-3 pr-3 min-[750px]:gap-7 min-[750px]:pr-7">
                <Link href={href} aria-label={label} className="relative aspect-square w-[clamp(64px,20vw,96px)] shrink-0 bg-[#f5f5f5] min-[750px]:w-[140px]">
                  <Image src={item.imageUrl} fill alt={item.productName} sizes="(max-width: 749px) 96px, 140px"
                    unoptimized={item.imageUrl.startsWith("http")} className="object-contain" />
                </Link>
                <div className="min-w-0 space-y-1.5 text-[13px] leading-[1.55] text-ink-muted [overflow-wrap:anywhere] min-[750px]:text-sm">
                  <Link href={href} className="block text-sm font-semibold text-ink underline-offset-4 hover:underline min-[750px]:text-lg">{item.productName}</Link>
                  {verified && <p>{formatPen(item.priceCents)}</p>}
                  {variant && <p>{variant}</p>}
                  {shortage && <p className="text-wine">{item.maxStock ? `Disponibles: ${item.maxStock}` : "Agotado"}</p>}
                </div>
              </div>
              <div className="col-span-full row-start-2 flex items-center gap-2 min-[750px]:col-span-1 min-[750px]:col-start-2 min-[750px]:row-start-1">
                <div className="flex h-[45px] items-center border border-black/45">
                  <button type="button" aria-label={`Disminuir cantidad de ${label}`} disabled={!verified || item.quantity <= 1 || !item.maxStock}
                    onClick={() => updateQuantity(item.variantId, item.quantity - 1)} className={countButton}>
                    <Minus className="size-4" strokeWidth={1.3} />
                  </button>
                  <output className="min-w-10 text-center text-sm">{item.quantity}</output>
                  <button type="button" aria-label={`Aumentar cantidad de ${label}`} disabled={!verified || item.quantity >= item.maxStock}
                    onClick={() => updateQuantity(item.variantId, item.quantity + 1)} className={countButton}>
                    <Plus className="size-4" strokeWidth={1.3} />
                  </button>
                </div>
                <button type="button" aria-label={`Quitar ${label}`} onClick={() => updateQuantity(item.variantId, 0)}
                  className="grid size-11 cursor-pointer place-items-center hover:text-wine">
                  <Trash2 className="size-[18px]" strokeWidth={1.4} />
                </button>
              </div>
              <span className="col-start-2 row-start-1 whitespace-nowrap text-right text-sm tracking-wide min-[750px]:col-start-3 min-[750px]:text-base">
                {verified && !shortage ? formatPen(item.priceCents * item.quantity) : "—"}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="ml-auto mt-8 flex max-w-md flex-col items-end gap-3 text-right">
        <div className="flex flex-wrap items-baseline justify-end gap-x-5 gap-y-1">
          <h2 className="text-base font-semibold min-[750px]:text-lg">Subtotal estimado</h2>
          <output className="text-lg tracking-wide">{verified && !hasShortage ? formatPen(subtotalCents) : "—"}</output>
        </div>
        <div role="status" className="text-sm leading-relaxed text-ink-muted">
          {availability === "failed" ? (
            <>
              No se pudieron verificar precios y existencias.{" "}
              <button type="button" className="cursor-pointer text-wine underline underline-offset-4" onClick={retryCheck}>Reintentar</button>
            </>
          ) : !verified ? "Verificando precios y existencias…"
            : hasShortage ? "Revisa las cantidades o quita los productos agotados."
            : availability === "updated" ? "Actualizamos tu carrito con los datos del catálogo."
            : `${totalItems} ${totalItems === 1 ? "artículo" : "artículos"} · Precios y existencias verificados.`}
        </div>
        {preview && verified && !hasShortage && (
          <Link href="/checkout" className={actionClass + " mt-2 w-full"}>Simular compra</Link>
        )}
      </div>
    </div>
  );
}
