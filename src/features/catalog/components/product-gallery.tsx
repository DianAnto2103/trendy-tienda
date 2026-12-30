"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, ZoomIn, X } from "lucide-react";
import { useRef, useState } from "react";
import { missingPhoto } from "@/features/catalog/product-media";
import { cn } from "@/lib/utils";

type Props = { name: string; image: string; photos?: string[] };

export function ProductGallery({ name, image, photos = [] }: Props) {
  const list = Array.from(new Set([image, ...photos])).filter(Boolean);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const caption = `${name}, foto ${index + 1} de ${list.length}`;
  const current = list[index] ?? image;

  function advance(delta: number) {
    setIndex((old) => (old + delta + list.length) % list.length);
  }

  const arrows = list.length > 1 && (
    <>
      <button type="button" aria-label="Foto anterior" onClick={() => advance(-1)} className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/95 text-wine shadow-sm hover:bg-blush sm:left-4">
        <ChevronLeft className="size-5" />
      </button>
      <button type="button" aria-label="Foto siguiente" onClick={() => advance(1)} className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/95 text-wine shadow-sm hover:bg-blush sm:right-4">
        <ChevronRight className="size-5" />
      </button>
    </>
  );

  return (
    <section
      aria-label="Galería del producto"
      className="mx-auto w-full min-w-0 self-start min-[750px]:sticky min-[750px]:top-24 min-[750px]:max-w-[min(100%,max(350px,calc(100vh-280px)))]"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") advance(-1);
        if (event.key === "ArrowRight") advance(1);
      }}
    >
      <div
        className="relative aspect-square w-full overflow-hidden border border-ink/5 bg-[#f5f5f5]"
        onTouchStart={(event) => { start.current = event.touches[0].clientX; }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={(event) => {
          if (start.current === null) return;
          const delta = event.changedTouches[0].clientX - start.current;
          if (Math.abs(delta) > 55) advance(delta > 0 ? -1 : 1);
          start.current = null;
        }}
      >
        <button
          type="button"
          aria-label={current === missingPhoto ? "Foto no disponible" : "Ampliar fotografía"}
          disabled={current === missingPhoto}
          className="group/zoom absolute inset-0 cursor-zoom-in disabled:cursor-default"
          onClick={() => { setZoom(true); viewer.current?.showModal(); }}
        >
          <Image src={current} alt={caption} fill unoptimized={current.startsWith("http")} sizes="(max-width: 767px) 100vw, 650px" className="object-contain" loading="eager" />
          {current !== missingPhoto && <span className="absolute left-[12px] top-[12px] grid size-8 place-items-center rounded-full border border-ink/10 bg-[var(--paper)] text-ink min-[990px]:opacity-0 min-[990px]:group-hover/zoom:opacity-100 group-focus-visible/zoom:opacity-100 pointer-coarse:opacity-100">
            <ZoomIn className="size-[14px]" strokeWidth={1.3} />
          </span>}
        </button>
        {arrows}
        <span className="sr-only" role="status">{caption}</span>
      </div>
      {list.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          {list.map((src, i) => (
            <button
              type="button"
              key={src}
              onClick={() => setIndex(i)}
              aria-label={`Ver fotografía ${i + 1}`}
              aria-pressed={i === index}
              className={cn("relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-sm border bg-nude/50 hover:border-ink-muted sm:size-20", index === i ? "border-wine" : "border-transparent")}
            >
              <Image src={src} alt="" fill unoptimized={src.startsWith("http")} sizes="80px" className="object-contain" />
            </button>
          ))}
        </div>
      ) : null}
      <dialog
        ref={viewer}
        aria-label="Fotografía ampliada"
        onClose={() => setZoom(false)}
        className="fixed inset-0 m-auto h-[93dvh] w-[94vw] max-w-none rounded-md bg-white text-ink backdrop:bg-ink/65"
        onClick={(event) => { if (event.target === event.currentTarget) viewer.current?.close(); }}
      >
        {zoom ? (
          <div className="relative size-full">
            <Image src={current} alt={caption} fill unoptimized={current.startsWith("http")} sizes="94vw" className="object-contain" />
            <button className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-sm" type="button" onClick={() => viewer.current?.close()} aria-label="Cerrar fotografía"><X className="size-5" /></button>
            {arrows}
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-sm text-wine" role="status">{index + 1} / {list.length}</span>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
