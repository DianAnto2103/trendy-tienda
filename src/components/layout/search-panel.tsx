"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { formatPen, productHref } from "@/features/catalog/utils";

interface SearchPanelProps {
  onClose: () => void;
  suggestions: string[];
}

type SearchProduct = { name: string; slug: string; variantId?: string; imageUrl: string; priceCents: number };
type SearchResponse = { query: string; products: SearchProduct[]; failed?: boolean };

export function SearchPanel({ onClose, suggestions }: SearchPanelProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const term = query.trim();
  const result = response?.query === term ? response : null;
  const href = term ? "/catalogo?q=" + encodeURIComponent(term) : "/catalogo";

  useEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const request = await fetch("/api/catalogo/buscar?q=" + encodeURIComponent(term), {
          signal: controller.signal,
        });
        if (!request.ok) throw new Error("Búsqueda no disponible");
        const { products } = await request.json() as { products: SearchProduct[] };
        if (!controller.signal.aborted) setResponse({ query: term, products: products.slice(0, 5) });
      } catch {
        if (!controller.signal.aborted) setResponse({ query: term, products: [], failed: true });
      }
    }, 240);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [term]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Buscar en Trendy"
      className="mx-auto my-0 max-h-[90dvh] w-full max-w-none overflow-y-auto bg-white p-0 text-ink backdrop:bg-ink/35 backdrop:backdrop-blur-[2px] animate-slide-down-soft"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="mx-auto max-w-3xl px-5 py-6 sm:py-9">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            onClose();
            router.push(href);
          }}
          className="flex items-center gap-3 border-b border-wine/40 pb-3 focus-within:border-wine"
        >
          <input
            type="search"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            aria-label="Buscar productos"
            placeholder="Buscar productos, marcas o tonos"
            className="min-w-0 flex-1 py-2 text-base text-ink outline-none placeholder:text-ink-muted sm:text-xl"
          />
          <button type="submit" aria-label="Buscar" className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-wine hover:bg-blush">
            <Search className="size-5" strokeWidth={1.6} />
          </button>
          <button type="button" aria-label="Cerrar búsqueda" onClick={onClose} className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-blush text-wine hover:bg-blush-deep">
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </form>

        {term.length < 2 ? (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-[.14em] text-ink-muted">Explorar</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestions.map((label) => (
                <Link
                  href={"/catalogo?q=" + encodeURIComponent(label)}
                  key={label}
                  onClick={onClose}
                  className="rounded-full bg-blush px-4 py-2 text-sm text-wine transition-colors hover:bg-blush-deep"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <p role="status" className="text-sm text-ink-muted">
              {!result ? "Buscando…"
                : result.failed ? "No pudimos cargar las sugerencias. Prueba en el catálogo."
                : !result.products.length ? "No encontramos coincidencias. Prueba con otro nombre."
                : "Productos sugeridos"}
            </p>
            <ul className="mt-2 divide-y divide-border/70">
              {result?.products.map((product) => (
                <li key={product.slug}>
                  <Link
                    href={productHref(product.slug, product.variantId)}
                    onClick={onClose}
                    className="group flex items-center gap-4 py-3 text-sm hover:text-wine"
                  >
                    <Image
                      src={product.imageUrl}
                      width={56}
                      height={56}
                      unoptimized={product.imageUrl.startsWith("http")}
                      className="size-14 shrink-0 object-contain"
                      alt=""
                    />
                    <span className="flex-1 font-medium">{product.name}</span>
                    <span className="shrink-0 text-wine">{formatPen(product.priceCents)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={result && !result.products.length && !result.failed ? "/catalogo" : href}
              onClick={onClose}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 bg-wine px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-wine-hover"
            >
              {result && !result.products.length && !result.failed ? "Explorar el catálogo" : "Ver todos los resultados"}
              <ArrowRight className="size-4" />
            </Link>
          </div>
        )}
      </div>
    </dialog>
  );
}
