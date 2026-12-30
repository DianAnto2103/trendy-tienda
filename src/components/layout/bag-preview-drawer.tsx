"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/features/cart/cart-context";
import { formatPen, productHref } from "@/features/catalog/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface BagPreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categoriesHref?: string;
}

export function BagPreviewDrawer({
  isOpen,
  onClose,
  categoriesHref = "/catalogo",
}: BagPreviewDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cart = useCart();
  const items = cart?.items ?? [];
  const subtotalCents = cart?.subtotalCents ?? 0;
  const verified = cart?.availability === "verified" || cart?.availability === "updated";
  const hasShortage = items.some((item) => item.quantity > item.maxStock);
  const preview = !isSupabaseConfigured();
  const canPreview = preview && verified && items.length > 0 && !hasShortage;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Bolsa de compras"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="my-0 mr-0 ml-auto h-dvh max-h-none w-[min(92vw,400px)] max-w-none border-l border-border bg-white p-0 text-ink backdrop:bg-[#2b151b]/35 backdrop:backdrop-blur-[1px] animate-drawer-right"
    >
      <div className="flex h-full min-h-[26rem] flex-col">
        <div className="flex min-h-16 items-center justify-between border-b border-border px-5">
          <h2 className="font-serif text-lg font-medium text-wine">
            Tu bolsa ({cart?.totalItems ?? 0})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar bolsa"
            className="inline-flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-blush hover:text-wine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-blush text-wine">
              <ShoppingBag className="size-7" strokeWidth={1.4} />
            </div>
            <p className="font-serif text-xl font-medium text-foreground">
              Tu bolsa está vacía
            </p>
            <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-ink-muted">
              Explora nuestros productos y elige tus tonos favoritos para agregarlos aquí.
            </p>
            <Link
              href={categoriesHref}
              onClick={onClose}
              className="mt-7 inline-flex h-11 items-center justify-center bg-wine px-7 text-xs font-medium uppercase tracking-[0.12em] text-primary-foreground transition-colors hover:bg-wine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <>
            <div role="status" className="bg-blush px-5 py-2 text-sm text-wine">
              {cart?.availability === "failed" ? (
                <>
                  No se pudieron verificar precios y existencias.{" "}
                  <button type="button" className="underline" onClick={cart.retryCheck}>
                    Reintentar
                  </button>
                </>
              ) : !verified ? "Verificando precios y existencias…"
                : hasShortage ? "Revisa las cantidades o quita los productos agotados."
                : preview ? "Vista previa del catálogo. Puedes simular la compra sin hacer pedidos ni pagos."
                : cart?.availability === "updated" ? "Actualizamos tu bolsa con los datos del catálogo."
                : "Precios y existencias verificados."}
            </div>
            <div className="flex-1 divide-y divide-border overflow-y-auto px-5 py-3">
              {items.map((item) => (
                <div key={item.variantId} className="flex gap-3.5 py-4">
                  <Link
                    href={productHref(item.productSlug, item.variantId)}
                    onClick={onClose}
                    className="relative size-20 shrink-0 overflow-hidden bg-nude"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      unoptimized={item.imageUrl.startsWith("http")}
                      sizes="80px"
                      className="object-contain"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={productHref(item.productSlug, item.variantId)}
                          onClick={onClose}
                          className="line-clamp-2 text-sm font-medium text-ink hover:text-wine"
                        >
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => cart?.removeItem(item.variantId)}
                          aria-label={`Quitar ${item.productName}, ${item.variantName}`}
                          className="text-ink-muted hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                        {item.shadeHex ? (
                          <span
                            className="inline-block size-2.5 rounded-full border border-border"
                            style={{ backgroundColor: item.shadeHex }}
                          />
                        ) : null}
                        <span>{item.variantName}</span>
                      </div>
                      {verified && item.quantity > item.maxStock ? (
                        <p className="mt-1 text-xs text-destructive">
                          {item.maxStock === 0 ? "Producto no disponible"
                            : preview ? "Reduce la cantidad para continuar" : `Disponibles: ${item.maxStock}`}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex h-7 items-center rounded border border-border">
                        <button
                          type="button"
                          aria-label={`Disminuir cantidad de ${item.productName}, ${item.variantName}`}
                          disabled={!verified || item.maxStock === 0}
                          onClick={() =>
                            cart?.updateQuantity(item.variantId, item.quantity - 1)
                          }
                          className="inline-flex size-7 items-center justify-center text-ink hover:bg-blush cursor-pointer"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span aria-live="polite" className="px-2 text-xs font-medium text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar cantidad de ${item.productName}, ${item.variantName}`}
                          disabled={!verified || item.quantity >= item.maxStock}
                          onClick={() =>
                            cart?.updateQuantity(item.variantId, item.quantity + 1)
                          }
                          className="inline-flex size-7 items-center justify-center text-ink hover:bg-blush disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-wine">
                        {verified && item.quantity <= item.maxStock
                          ? formatPen(item.priceCents * item.quantity)
                          : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border bg-nude/40 p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-muted">Subtotal estimado</span>
                <span className="font-serif text-xl font-medium text-wine">
                  {verified && !hasShortage ? formatPen(subtotalCents) : "—"}
                </span>
              </div>
              {canPreview ? (
                <Link
                  href="/checkout"
                  onClick={onClose}
                  className="flex h-11 w-full items-center justify-center rounded-md bg-wine text-sm font-medium text-primary-foreground transition-colors hover:bg-wine-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Simular compra
                </Link>
              ) : null}
              <Link
                href="/catalogo"
                onClick={onClose}
                className={`flex h-11 w-full items-center justify-center rounded-md text-sm font-medium transition-colors ${canPreview
                  ? "text-wine underline underline-offset-4 hover:bg-blush"
                  : "bg-wine text-primary-foreground hover:bg-wine-hover"}`}
              >
                Seguir explorando
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
