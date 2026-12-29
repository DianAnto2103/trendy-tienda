"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { HeroBannerItem } from "@/types/home";

interface EntryShowcaseProps {
  banners: [HeroBannerItem, HeroBannerItem];
}

interface BannerRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ExpansionState {
  href: string;
  rect: BannerRect;
  expanded: boolean;
}

const TRANSITION_DURATION_MS = 580;

export function EntryShowcase({ banners }: EntryShowcaseProps) {
  const router = useRouter();
  const primarySlotRef = useRef<HTMLDivElement>(null);

  const [expansion, setExpansion] = useState<ExpansionState | null>(null);
  const isTransitioning = expansion !== null;
  const targetHref = expansion?.href ?? null;

  useEffect(() => {
    const primaryHref = banners[0].href;
    if (primaryHref && !banners[0].disabled) {
      router.prefetch(primaryHref);
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setExpansion(null);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [banners, router]);

  useEffect(() => {
    if (!isTransitioning || !targetHref) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Doble rAF garantiza que el navegador pinte la posición inicial exacta antes de expandir.
    let nestedRafId: number | null = null;
    const rafId = requestAnimationFrame(() => {
      nestedRafId = requestAnimationFrame(() => {
        setExpansion((prev) => (prev ? { ...prev, expanded: true } : prev));
      });
    });

    const timerId = setTimeout(() => {
      router.push(targetHref, { scroll: true });
    }, TRANSITION_DURATION_MS);

    return () => {
      cancelAnimationFrame(rafId);
      if (nestedRafId !== null) cancelAnimationFrame(nestedRafId);
      clearTimeout(timerId);
      document.body.style.overflow = previousOverflow;
    };
  }, [isTransitioning, targetHref, router]);

  const handlePrimaryClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    banner: HeroBannerItem
  ) => {
    if (
      !banner.href ||
      banner.disabled ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();

    if (isTransitioning) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || !primarySlotRef.current) {
      router.push(banner.href, { scroll: true });
      return;
    }

    const domRect = primarySlotRef.current.getBoundingClientRect();
    setExpansion({
      href: banner.href,
      rect: {
        top: domRect.top,
        left: domRect.left,
        width: domRect.width,
        height: domRect.height,
      },
      expanded: false,
    });
  };

  return (
    <section
      id="inicio"
      aria-label="Selecciona tu espacio Trendy"
      className="bg-white"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-4 sm:px-6 sm:py-6 lg:px-10 lg:py-7">
        <h1 className="sr-only">
          Trendy — Selecciona Trendy Maquillaje o Trendy Store
        </h1>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5">
          {banners.map((banner, index) => {
            const isPrimaryInteractive = !banner.disabled && Boolean(banner.href);

            if (isPrimaryInteractive && banner.href) {
              const expandedStyle =
                expansion !== null
                  ? expansion.expanded
                    ? {
                        top: 0,
                        left: 0,
                        width: "100vw",
                        height: "100dvh",
                      }
                    : {
                        top: expansion.rect.top,
                        left: expansion.rect.left,
                        width: expansion.rect.width,
                        height: expansion.rect.height,
                      }
                  : undefined;

              return (
                <div
                  key={banner.id}
                  ref={index === 0 ? primarySlotRef : undefined}
                  className="relative aspect-square w-full"
                >
                  {/*
                    Se expande el mismo nodo <Link>/<Image> ya decodificado en memoria
                    para mantener la fotografía 100% visible, sin recargas ni destellos blancos.
                  */}
                  <Link
                    href={banner.href}
                    onClick={(event) => handlePrimaryClick(event, banner)}
                    aria-label={banner.alt}
                    style={expandedStyle}
                    className={cn(
                      "group block cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      banner.backgroundClassName,
                      isTransitioning
                        ? "pointer-events-none fixed z-50 transition-[top,left,width,height] duration-[580ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[top,left,width,height]"
                        : "absolute inset-0 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-22px_rgba(109,33,54,0.38)]"
                    )}
                  >
                    <Image
                      src={banner.src}
                      alt={banner.alt}
                      fill
                      loading="eager"
                      fetchPriority="high"
                      sizes="(max-width: 767px) 100vw, 50vw"
                      className={cn(
                        "object-cover transition-transform duration-[580ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                        banner.trimWhiteBorder
                          ? isTransitioning
                            ? expansion.expanded
                              ? "scale-[1.09]"
                              : "scale-[1.06]"
                            : "scale-[1.06] group-hover:scale-[1.095]"
                          : isTransitioning
                            ? expansion.expanded
                              ? "scale-[1.03]"
                              : "scale-100"
                            : "group-hover:scale-[1.035]"
                      )}
                    />
                  </Link>
                </div>
              );
            }

            return (
              <div
                key={banner.id}
                aria-disabled="true"
                className={cn(
                  "group relative block aspect-square w-full overflow-hidden transition-[transform,box-shadow,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  banner.backgroundClassName,
                  isTransitioning
                    ? "pointer-events-none scale-[0.98] opacity-0"
                    : "hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-22px_rgba(20,20,20,0.35)]"
                )}
              >
                <Image
                  src={banner.src}
                  alt={banner.alt}
                  fill
                  loading="eager"
                  sizes="(max-width: 767px) 100vw, 50vw"
                  className={cn(
                    "object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    banner.trimWhiteBorder
                      ? "scale-[1.06] group-hover:scale-[1.075]"
                      : "group-hover:scale-[1.015]"
                  )}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
