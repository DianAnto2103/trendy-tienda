import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { HeroBannerItem } from "@/types/home";

interface HeroDualBannersProps {
  banners: [HeroBannerItem, HeroBannerItem];
}

export function HeroDualBanners({ banners }: HeroDualBannersProps) {
  return (
    <section
      id="inicio"
      aria-label="Presentación principal de Trendy"
      className="bg-white"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-4 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
        <h1 className="sr-only">
          Trendy — Tienda online de maquillaje y productos de belleza
        </h1>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5">
          {banners.map((banner, index) => {
            const isInteractive = !banner.disabled && Boolean(banner.href);
            const imageElement = (
              <Image
                src={banner.src}
                alt={banner.alt}
                fill
                loading="eager"
                fetchPriority={index === 0 ? "high" : undefined}
                sizes="(max-width: 767px) 100vw, 50vw"
                className={cn(
                  "object-cover transition-transform duration-700 ease-out",
                  banner.trimWhiteBorder
                    ? cn("scale-[1.06]", isInteractive && "group-hover:scale-[1.085]")
                    : isInteractive && "group-hover:scale-[1.025]"
                )}
              />
            );

            if (isInteractive && banner.href) {
              return (
                <Link
                  key={banner.id}
                  href={banner.href}
                  aria-label={banner.alt}
                  className={cn(
                    "group relative block aspect-square w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    banner.backgroundClassName
                  )}
                >
                  {imageElement}
                </Link>
              );
            }

            return (
              <div
                key={banner.id}
                aria-disabled="true"
                className={cn(
                  "relative block aspect-square w-full overflow-hidden",
                  banner.backgroundClassName
                )}
              >
                {imageElement}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
