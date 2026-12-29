"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/features/cart/cart-context";

interface BagPreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categoriesHref?: string;
}

function formatPen(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export function BagPreviewDrawer({
  isOpen,
  onClose,
  categoriesHref = "/catalogo",
}: BagPreviewDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const cart = useCart();
  const items = cart?.items ?? [];
  const subtotalCents = cart?.subtotalCents ?? 0;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Bolsa de compras"
    >
      <button
        type="button"
        aria-label="Cerrar bolsa"
        onClick={onClose}
        className="fixed inset-0 bg-[#2b151b]/35 backdrop-blur-[1px] animate-overlay-in cursor-pointer"
      />

      <aside className="relative z-10 flex h-full w-[min(92vw,400px)] flex-col bg-white border-l border-border animate-drawer-right">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <h2 className="font-serif text-lg font-medium text-wine">
            Tu bolsa ({cart?.totalItems ?? 0})
          </h2>
          <button
            ref={closeButtonRef}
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
            <div className="flex-1 divide-y divide-border overflow-y-auto px-5 py-3">
              {items.map((item) => (
                <div key={item.variantId} className="flex gap-3.5 py-4">
                  <Link
                    href={`/producto/${item.productSlug}`}
                    onClick={onClose}
                    className="relative size-20 shrink-0 overflow-hidden bg-nude"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/producto/${item.productSlug}`}
                          onClick={onClose}
                          className="line-clamp-2 text-sm font-medium text-ink hover:text-wine"
                        >
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => cart?.removeItem(item.variantId)}
                          aria-label={`Quitar ${item.productName}`}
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
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex h-7 items-center rounded border border-border">
                        <button
                          type="button"
                          aria-label="Disminuir cantidad"
                          onClick={() =>
                            cart?.updateQuantity(item.variantId, item.quantity - 1)
                          }
                          className="inline-flex size-7 items-center justify-center text-ink hover:bg-blush cursor-pointer"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="px-2 text-xs font-medium text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Aumentar cantidad"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() =>
                            cart?.updateQuantity(item.variantId, item.quantity + 1)
                          }
                          className="inline-flex size-7 items-center justify-center text-ink hover:bg-blush disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-wine">
                        {formatPen(item.priceCents * item.quantity)}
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
                  {formatPen(subtotalCents)}
                </span>
              </div>
              <Link
                href="/catalogo"
                onClick={onClose}
                className="flex h-11 w-full items-center justify-center bg-wine text-xs font-medium uppercase tracking-[0.12em] text-primary-foreground transition-colors hover:bg-wine-hover"
              >
                Seguir explorando
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
