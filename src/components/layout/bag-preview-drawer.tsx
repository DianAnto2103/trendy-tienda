"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ShoppingBag, X } from "lucide-react";

interface BagPreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categoriesHref?: string;
}

export function BagPreviewDrawer({
  isOpen,
  onClose,
  categoriesHref = "#categorias",
}: BagPreviewDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

      <aside className="relative z-10 flex h-full w-[min(90vw,380px)] flex-col bg-white border-l border-border animate-drawer-right">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <h2 className="font-serif text-lg font-medium text-wine">
            Tu bolsa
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

        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-blush text-wine">
            <ShoppingBag className="size-7" strokeWidth={1.4} />
          </div>
          <p className="font-serif text-xl font-medium text-foreground">
            Tu bolsa está vacía
          </p>
          <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-ink-muted">
            Pronto podrás agregar tus productos y tonos favoritos directamente desde nuestro catálogo.
          </p>
          <Link
            href={categoriesHref}
            onClick={onClose}
            className="mt-7 inline-flex h-11 items-center justify-center bg-wine px-7 text-xs font-medium uppercase tracking-[0.12em] text-primary-foreground transition-colors hover:bg-wine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Explorar categorías
          </Link>
        </div>
      </aside>
    </div>
  );
}
