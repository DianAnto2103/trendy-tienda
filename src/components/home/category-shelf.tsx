"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { storefrontCategories } from "@/features/catalog/taxonomy";
import { cn } from "@/lib/utils";

export function CategoryShelf({ categories, carousel }: {
  categories: readonly (typeof storefrontCategories)[number][];
  carousel: boolean;
}) {
  const rail = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  function move(offset: number) {
    const item = rail.current?.children[current + offset];
    item?.scrollIntoView({ block: "nearest", inline: "start" });
  }

  return (
    <>
      <ul
        ref={rail}
        onScroll={(event) => {
          const el = event.currentTarget;
          if (el.scrollWidth <= el.clientWidth || el.children.length < 2) return;
          const width = el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
          setCurrent(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
            ? categories.length - 1 : Math.max(0, Math.round(el.scrollLeft / width)));
        }}
        className={cn("gap-5 min-[990px]:grid min-[990px]:grid-cols-3 min-[990px]:gap-7", carousel
          ? "flex snap-x snap-mandatory overflow-x-auto motion-safe:scroll-smooth [scrollbar-width:none]"
          : "grid grid-cols-1")}
      >
        {categories.map(({ slug, name, store, image }, index) => (
          <li key={slug} className={cn("min-w-0", carousel && "max-[989px]:w-[87%] max-[989px]:shrink-0 max-[989px]:snap-start")}>
            <Link href={`/catalogo?tienda=${store}&categoria=${slug}`} className="group block">
              <div className="relative aspect-square overflow-hidden bg-[#f5f5f5]">
                <Image src={`/images/${image}.jpg`} alt="" fill sizes="(max-width: 989px) 96vw, (max-width: 1600px) 32vw, 482px"
                  loading={store === "store" && index === 0 ? "eager" : "lazy"}
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
              </div>
              <h3 className="py-[17px] text-base font-semibold leading-snug tracking-[.025em] group-hover:underline min-[750px]:text-lg">
                {name} <ArrowRight className="ml-1 inline size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </h3>
            </Link>
          </li>
        ))}
      </ul>
      {carousel && (
        <div className="flex items-center justify-center gap-3 text-xs min-[990px]:hidden">
          <button type="button" aria-label="Categoría anterior" disabled={current === 0} onClick={() => move(-1)} className="grid size-11 place-items-center disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <span aria-live="polite">{current + 1} / {categories.length}</span>
          <button type="button" aria-label="Categoría siguiente" disabled={current === categories.length - 1} onClick={() => move(1)} className="grid size-11 place-items-center disabled:opacity-30"><ChevronRight className="size-4" /></button>
        </div>
      )}
    </>
  );
}
