"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { HeroBannerItem } from "@/types/home";

interface EntryShowcaseProps {
  banners: [HeroBannerItem, HeroBannerItem];
}

const TRANSITION_DURATION_MS = 380;

export function EntryShowcase({ banners }: EntryShowcaseProps) {
  const router = useRouter();
  const [targetHref, setTargetHref] = useState<string | null>(null);
  const isTransitioning = targetHref !== null;

  useEffect(() => {
    const primaryHref = banners[0].href;
    if (primaryHref && !banners[0].disabled) {
      router.prefetch(primaryHref);
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setTargetHref(null);
      }
    };

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      // En Next.js 16 (cacheComponents / <Activity>), al salir de `/` se limpian los efectos;
      // restablecer el estado asegura que al pulsar "Atrás" la portada reaparezca limpia.
      setTargetHref(null);
    };
  }, [banners, router]);

  useEffect(() => {
    if (!targetHref) return;

    const timerId = setTimeout(() => {
      router.push(targetHref, { scroll: true });
    }, TRANSITION_DURATION_MS);

    return () => clearTimeout(timerId);
  }, [targetHref, router]);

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

    if (prefersReducedMotion) {
      router.push(banner.href, { scroll: true });
      return;
    }

    setTargetHref(banner.href);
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
          {banners.map((banner) => {
            const isPrimaryInteractive = !banner.disabled && Boolean(banner.href);

            if (isPrimaryInteractive && banner.href) {
              return (
                <Link
                  key={banner.id}
                  href={banner.href}
                  onClick={(event) => handlePrimaryClick(event, banner)}
                  aria-label={banner.alt}
                  className={cn(
                    "group relative block aspect-square w-full cursor-pointer overflow-hidden transition-[transform,opacity,box-shadow] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    banner.backgroundClassName,
                    isTransitioning
                      ? "pointer-events-none scale-[1.03] opacity-0 will-change-[transform,opacity]"
                      : "hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-22px_rgba(109,33,54,0.38)]"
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
                      "object-cover transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                      banner.trimWhiteBorder
                        ? isTransitioning
                          ? "scale-[1.11]"
                          : "scale-[1.06] group-hover:scale-[1.09]"
                        : isTransitioning
                          ? "scale-[1.05]"
                          : "group-hover:scale-[1.03]"
                    )}
                  />
                </Link>
              );
            }

            return (
              <div
                key={banner.id}
                aria-disabled="true"
                className={cn(
                  "group relative block aspect-square w-full overflow-hidden transition-[transform,opacity,box-shadow] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  banner.backgroundClassName,
                  isTransitioning
                    ? "pointer-events-none scale-[0.985] opacity-0"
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
                    "object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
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
