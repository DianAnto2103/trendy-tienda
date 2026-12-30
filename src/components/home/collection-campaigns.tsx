"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const campaigns = [
  {
    desktop: "/images/campaigns/banner-d.jpg",
    mobile: "/images/campaigns/banner-c.jpg",
    title: "Regalo sorpresa por compras desde S/ 500. Explorar productos",
    href: "/catalogo?tienda=collection",
  },
  {
    desktop: "/images/campaigns/banner-b.jpg",
    mobile: "/images/campaigns/banner-a.jpg",
    title: "Descubre los calendarios de Adviento de belleza de 7 y 12 días",
    href: "/catalogo?tienda=collection&categoria=especiales",
  },
];

export function CollectionCampaigns() {
  const [index, setIndex] = useState(0);
  const touch = useRef<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const auto = !paused && !hovered && !focused && !reduced;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!auto) return;
    const interval = window.setInterval(() => {
      if (!document.hidden) setIndex((previous) => (previous + 1) % campaigns.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [auto]);

  function change(delta: number) {
    setIndex((previous) => (previous + delta + campaigns.length) % campaigns.length);
  }

  return (
    <section aria-label="Campañas de Trendy Collection" aria-roledescription="carrusel"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div aria-live={auto ? "off" : "polite"} className="overflow-hidden"
        onTouchStart={(event) => { touch.current = event.touches[0].clientX; }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={(event) => {
          if (touch.current === null) return;
          const distance = event.changedTouches[0].clientX - touch.current;
          if (Math.abs(distance) > 50) change(distance < 0 ? 1 : -1);
          touch.current = null;
        }}>
        <div className="flex motion-safe:transition-transform motion-safe:duration-500" style={{ transform: `translateX(-${index * 100}%)` }}>
          {campaigns.map((item, i) => (
            <Link key={item.desktop} href={item.href} inert={i !== index}
              className="relative block aspect-[1080/1400] w-full shrink-0 bg-blush focus-visible:outline-2 focus-visible:-outline-offset-2 min-[750px]:aspect-[1800/844]">
              <picture>
                <source media="(max-width: 749px)" srcSet={item.mobile} />
                <Image src={item.desktop} alt={item.title} fill unoptimized loading="eager" fetchPriority={i ? "low" : "high"} />
              </picture>
            </Link>
          ))}
        </div>
      </div>
      <div className="relative flex h-[46px] items-center justify-center border-y border-ink/10 text-ink-muted">
        <button type="button" onClick={() => change(-1)} aria-label="Campaña anterior" className="mr-3 grid size-11 cursor-pointer place-items-center">
          <ChevronLeft className="size-[15px]" strokeWidth={1.5} />
        </button>
        {campaigns.map((campaign, i) => (
          <button key={campaign.desktop} type="button" aria-label={`Campaña ${i + 1}`} aria-pressed={index === i}
            onClick={() => setIndex(i)} className="grid h-11 w-[30px] cursor-pointer place-items-center">
            <span className={cn("size-[10px] rounded-full border border-ink/50", index === i && "bg-ink")} />
          </button>
        ))}
        <button type="button" onClick={() => change(1)} aria-label="Siguiente campaña" className="ml-3 grid size-11 cursor-pointer place-items-center">
          <ChevronRight className="size-[15px]" strokeWidth={1.5} />
        </button>
        <button type="button" aria-label={paused || reduced ? "Reproducir presentación" : "Pausar presentación"}
          onClick={() => {
            if (paused || reduced) {
              setPaused(false);
              setReduced(false);
              setHovered(false);
              setFocused(false);
            } else {
              setPaused(true);
            }
          }}
          className="absolute right-2 grid size-11 cursor-pointer place-items-center min-[750px]:static min-[750px]:ml-2 min-[750px]:border-l min-[750px]:border-ink/10">
          {paused || reduced ? <Play className="size-3" fill="currentColor" /> : <Pause className="size-3" fill="currentColor" />}
        </button>
      </div>
    </section>
  );
}
