"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { storefrontCategories } from "@/features/catalog/taxonomy";
import { cn } from "@/lib/utils";

function slideWidth(list: HTMLUListElement) {
  const [first, second] = list.children;
  if (!second) return 0;
  return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
}

export function CategoryShelf({ categories, carousel }: {
  categories: readonly (typeof storefrontCategories)[number][];
  carousel: boolean;
}) {
  const rail = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  const [pages, setPages] = useState(categories.length);

  useEffect(() => {
    const list = rail.current;
    if (!carousel || !list) return;

    // En tablet caben dos categorías y las dos últimas comparten la misma parada.
    function measure() {
      if (!list) return;
      const step = slideWidth(list);
      if (step <= 0) return;
      const last = Math.max(0, Math.round((list.scrollWidth - list.clientWidth) / step));
      setPages(last + 1);
      setCurrent(Math.min(last, Math.max(0, Math.round(list.scrollLeft / step))));
    }

    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.addEventListener("scroll", measure, { passive: true });
    return () => {
      list.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [carousel, categories.length]);

  function move(offset: number) {
    const list = rail.current;
    if (list) list.scrollTo({ left: (current + offset) * slideWidth(list) });
  }

  return (
    <>
      <ul
        ref={rail}
        className={cn("gap-x-[var(--grid-gap-x)] gap-y-[var(--grid-gap-y)] min-[990px]:grid min-[990px]:grid-cols-3", carousel
          ? "flex snap-x snap-mandatory overflow-x-auto motion-safe:scroll-smooth [scrollbar-width:none]"
          : "grid grid-cols-1 min-[750px]:grid-cols-3")}
      >
        {categories.map(({ slug, name, store, image }, index) => (
          <li key={slug} className={cn("min-w-0", carousel && "max-[990px]:w-[96%] min-[750px]:max-[990px]:w-[46%] max-[990px]:shrink-0 max-[990px]:snap-start")}>
            <Link href={`/catalogo?tienda=${store}&categoria=${slug}`} className="group block">
              <div className="relative aspect-square overflow-hidden bg-[#f5f5f5]">
                <Image src={`/images/${image}.jpg`} alt="" fill sizes="(max-width: 989px) 96vw, (max-width: 1600px) 32vw, 482px"
                  loading={store === "store" && index === 0 ? "eager" : "lazy"}
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
              </div>
              <h3 className="py-[13px] text-[17px] font-semibold leading-[1.3] group-hover:underline min-[750px]:py-[17px] min-[750px]:text-lg">
                {name} <ArrowRight className="ml-1 inline size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </h3>
            </Link>
          </li>
        ))}
      </ul>
      {carousel && (
        <div className="mt-3 flex items-center justify-center gap-3 text-xs min-[990px]:hidden">
          <button type="button" aria-label="Categoría anterior" disabled={current === 0} onClick={() => move(-1)} className="grid size-11 place-items-center disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <span aria-live="polite">{current + 1} / {pages}</span>
          <button type="button" aria-label="Categoría siguiente" disabled={current >= pages - 1} onClick={() => move(1)} className="grid size-11 place-items-center disabled:opacity-30"><ChevronRight className="size-4" /></button>
        </div>
      )}
    </>
  );
}
