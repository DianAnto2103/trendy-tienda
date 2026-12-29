"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

const campaigns = [
  {
    desktop: "/images/campaigns/banner-b.jpg",
    mobile: "/images/campaigns/banner-a.jpg",
    title: "Descubre los calendarios de Adviento de belleza de 7 y 12 días",
    href: "/catalogo?tienda=collection&categoria=especiales",
  },
  {
    desktop: "/images/campaigns/banner-d.jpg",
    mobile: "/images/campaigns/banner-c.jpg",
    title: "Regalo sorpresa por compras desde S/ 500. Explorar productos",
    href: "/catalogo?tienda=collection",
  },
];

export function CollectionCampaigns() {
  const [index, setIndex] = useState(0);
  const touch = useRef<number | null>(null);
  const current = campaigns[index];

  function change(delta: number) {
    setIndex((previous) => (previous + delta + campaigns.length) % campaigns.length);
  }

  return (
    <section aria-label="Campañas de Trendy Collection" className="mx-auto max-w-[1440px]">
      <div
        aria-live="polite"
        onTouchStart={(event) => { touch.current = event.touches[0].clientX; }}
        onTouchEnd={(event) => {
          if (touch.current === null) return;
          const distance = event.changedTouches[0].clientX - touch.current;
          if (Math.abs(distance) > 50) change(distance < 0 ? 1 : -1);
          touch.current = null;
        }}
      >
        <Link href={current.href} className="relative block aspect-[1080/1400] bg-blush sm:aspect-[1800/844]">
          <picture>
            <source media="(max-width: 639px)" srcSet={current.mobile} />
            <Image src={current.desktop} alt={current.title} fill unoptimized loading="eager" fetchPriority="high" />
          </picture>
        </Link>
      </div>
      <div className="flex items-center justify-center gap-1 text-wine">
        <button type="button" onClick={() => change(-1)} aria-label="Campaña anterior" className="grid size-11 cursor-pointer place-items-center">
          <ChevronLeft className="size-5" />
        </button>
        {campaigns.map((campaign, i) => (
          <button
            key={campaign.desktop}
            type="button"
            aria-label={`Campaña ${i + 1}`}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
            className="grid h-11 w-8 cursor-pointer place-items-center"
          >
            <span className={cn("h-1 w-full rounded-full", index === i ? "bg-wine" : "bg-blush-deep")} />
          </button>
        ))}
        <button type="button" onClick={() => change(1)} aria-label="Siguiente campaña" className="grid size-11 cursor-pointer place-items-center">
          <ChevronRight className="size-5" />
        </button>
      </div>
    </section>
  );
}
