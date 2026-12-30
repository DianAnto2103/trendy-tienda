import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { HeroBannerItem } from "@/types/home";

interface EntryShowcaseProps {
  banners: [HeroBannerItem, HeroBannerItem];
}

const sizes = "(min-width: 1600px) 736px, (min-width: 990px) calc((100vw - 128px) / 2), (min-width: 750px) calc(100vw - 100px), calc(100vw - 30px)";

export function EntryShowcase({ banners }: EntryShowcaseProps) {
  return (
    <section id="inicio" aria-label="Selecciona tu espacio Trendy" className="bg-white">
      <h1 className="sr-only">Trendy Collection y Trendy Store</h1>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-y-1 px-[15px] pb-3 pt-[9px] min-[750px]:gap-y-2 min-[750px]:px-[50px] min-[750px]:pb-4 min-[750px]:pt-3 min-[990px]:grid-cols-2 min-[990px]:gap-x-7">
        {banners.map((banner) => {
          const photos = (
            <>
              <Image src={banner.src} alt={banner.alt} fill loading="eager" fetchPriority="high" sizes={sizes} className="object-cover" />
              {banner.hoverSrc && (
                <Image
                  src={banner.hoverSrc}
                  alt=""
                  fill
                  loading="eager"
                  sizes={sizes}
                  className="pointer-events-none scale-[1.02] object-cover opacity-0 transition-opacity duration-[1200ms] ease-[cubic-bezier(.4,0,.2,1)] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                />
              )}
            </>
          );
          const style = cn("group relative block aspect-square overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine", banner.backgroundClassName);
          return banner.href && !banner.disabled ? (
            <Link key={banner.id} href={banner.href} aria-label={banner.alt} className={style}>{photos}</Link>
          ) : (
            <div key={banner.id} className={style}>{photos}</div>
          );
        })}
      </div>
    </section>
  );
}
