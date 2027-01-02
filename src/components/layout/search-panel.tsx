"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { searchPreview, type SearchEntry } from "@/features/catalog/search";
import { formatPen, productHref } from "@/features/catalog/utils";

interface SearchPanelProps {
  onClose: () => void;
  suggestions: string[];
}

// Compartir la descarga entre el primer contacto con la lupa y la apertura.
// Las pulsaciones posteriores solo filtran las opciones en memoria.
let pending: Promise<SearchEntry[]> | null = null;
let expires = 0;

function loadSearchIndex() {
  if (pending && Date.now() < expires) return pending;
  expires = Date.now() + 15_000;
  pending = fetch("/api/catalogo/buscar?indice=1", { signal: AbortSignal.timeout(10_000) })
    .then(async (response) => {
      if (!response.ok) throw new Error("No se pudo cargar el catálogo");
      const data = await response.json() as { index: SearchEntry[] };
      if (!Array.isArray(data.index)) throw new Error("Índice de búsqueda no disponible");
      return data.index;
    })
    .catch((error) => {
      pending = null;
      throw error;
    });
  return pending;
}

export function preloadSearch() {
  void loadSearchIndex().catch(() => { /* Al abrir el panel se vuelve a intentar. */ });
}

// Preparar una sola vez, tras cargar la página. Las siguientes aperturas
// respetan la caducidad del índice sin descargarlo al cambiar de ruta.
export function prepareSearch() {
  if (pending) return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  if (document.readyState === "complete") {
    preloadSearch();
    return;
  }
  window.addEventListener("load", preloadSearch, { once: true });
  return () => window.removeEventListener("load", preloadSearch);
}

export function SearchPanel({ onClose, suggestions }: SearchPanelProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const term = query.trim();
  const { products, total } = useMemo(() => searchPreview(index ?? [], term), [index, term]);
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
    let active = true;
    loadSearchIndex().then(
      (entries) => { if (active) setIndex(entries); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [attempt]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Buscar en Trendy"
      className="mx-auto my-0 max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain bg-blush p-0 text-wine backdrop:bg-wine/25 animate-slide-down-soft"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="mx-auto max-w-[840px] px-[15px] py-4 min-[750px]:px-[50px] min-[750px]:py-9">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            onClose();
            router.push(href);
          }}
          className="flex items-center gap-[6px]"
        >
          <div className="relative flex min-w-0 flex-1 items-center">
            <input
              type="search"
              value={query}
              maxLength={100}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
              aria-label="Buscar productos"
              placeholder="Buscar productos o tonos"
              className="h-[47px] min-w-0 flex-1 border border-wine/60 pl-5 pr-12 text-base outline-wine placeholder:text-wine/80"
            />
            <button type="submit" aria-label="Buscar" className="absolute right-1 inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-wine hover:bg-blush">
              <Search className="size-5" strokeWidth={1.6} />
            </button>
          </div>
          <button type="button" aria-label="Cerrar búsqueda" onClick={onClose} className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blush text-wine hover:bg-blush-deep">
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </form>

        <div className="border border-t-0 border-wine/30 bg-white p-3 min-[560px]:mr-[50px] min-[560px]:p-5">
          {(!term || (index && !products.length)) && (
            <div className="mb-4 flex flex-wrap gap-2">
              {suggestions.map((label) => (
                <button key={label} type="button" onClick={() => setQuery(label)}
                  className="cursor-pointer rounded-full bg-blush px-3 py-2 text-xs text-wine hover:bg-blush-deep">
                  {label}
                </button>
              ))}
            </div>
          )}
          <div role="status" aria-live="polite" className="text-sm text-ink-muted">
            {failed ? (
              <>
                No pudimos cargar las sugerencias.{" "}
                <button type="button" className="cursor-pointer text-wine underline"
                  onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>Reintentar</button>
              </>
            ) : !index ? "Buscando…"
              : !products.length ? "No encontramos coincidencias. Prueba con otro nombre o tono."
              : !term ? "Productos sugeridos"
              : total > products.length ? `Mostrando ${products.length} de ${total} productos`
              : total === 1 ? "1 producto" : `${total} productos`}
          </div>
          <ul className="mt-2 divide-y divide-border/70">
            {products.map((product) => (
              <li key={product.slug}>
                <Link href={productHref(product.slug, product.variantId)} onClick={onClose} prefetch={false}
                  className="group grid grid-cols-[56px_1fr] items-center gap-x-3 gap-y-1 py-3 text-sm hover:text-wine min-[560px]:grid-cols-[56px_1fr_auto]">
                  <Image src={product.imageUrl} width={56} height={56} alt="" loading="eager"
                    unoptimized={product.imageUrl.startsWith("http")}
                    className="size-14 bg-[#f5f5f5] object-contain max-[560px]:row-span-2" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="font-medium underline-offset-4 group-hover:underline">{product.name}</span>
                    {(product.option || !product.available) && (
                      <span className="mt-0.5 block text-xs text-ink-muted">
                        {[product.option, !product.available && "Agotado"].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="whitespace-nowrap text-wine">{formatPen(product.priceCents)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={index && !products.length ? "/catalogo" : href} onClick={onClose} prefetch={false}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 bg-wine px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-wine-hover">
            {term && (!index || products.length) ? "Ver todos los resultados" : "Explorar el catálogo"}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </dialog>
  );
}
