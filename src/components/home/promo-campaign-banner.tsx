import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PromoCampaign } from "@/types/home";

interface PromoCampaignBannerProps {
  campaign: PromoCampaign;
  /** Cuando actúa como banner principal de `/maquillaje`, usa h1 y carga inmediata. */
  isHero?: boolean;
}

/**
 * Sección de campaña visual reutilizable.
 * Recibe los datos por props para poder intercambiar campañas sin modificar la estructura.
 */
export function PromoCampaignBanner({
  campaign,
  isHero = false,
}: PromoCampaignBannerProps) {
  const HeadingTag = isHero ? "h1" : "h2";

  return (
    <section
      id="campana"
      aria-labelledby={`campaign-title-${campaign.id}`}
      className={cn(
        "bg-white scroll-mt-20",
        isHero ? "py-0" : "py-6 sm:py-10 lg:py-12"
      )}
    >
      <div className="mx-auto max-w-[1440px] md:px-0">
        {/* Escritorio / Tablet: imagen panorámica con texto superpuesto sobre área limpia */}
        <div className="relative overflow-hidden bg-blush">
          {/* Imagen en móvil: se ubica arriba sin cubrir texto */}
          <div className="relative aspect-[16/10] w-full md:hidden">
            <Image
              src={campaign.imageSrc}
              alt={campaign.imageAlt}
              fill
              loading={isHero ? "eager" : undefined}
              fetchPriority={isHero ? "high" : undefined}
              sizes="100vw"
              className="object-cover object-right"
            />
          </div>

          {/* Imagen en tablet/escritorio: fondo editorial de borde a borde */}
          <div className="relative hidden md:block md:aspect-[16/7] md:min-h-[420px] lg:min-h-[500px] w-full">
            <Image
              src={campaign.imageSrc}
              alt={campaign.imageAlt}
              fill
              loading={isHero ? "eager" : undefined}
              fetchPriority={isHero ? "high" : undefined}
              sizes="(max-width: 1440px) 100vw, 1440px"
              className="object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#fbf1f0]/95 via-[#fbf1f0]/75 to-transparent"
            />
          </div>

          {/* Bloque de contenido */}
          <div className="px-5 py-10 sm:px-8 md:absolute md:inset-0 md:flex md:items-center md:px-12 lg:px-20">
            <div className="max-w-lg">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-wine">
                {campaign.eyebrow}
              </p>

              <HeadingTag
                id={`campaign-title-${campaign.id}`}
                className="mt-3 font-serif text-[2rem] font-medium leading-[1.12] tracking-[-0.02em] text-ink sm:text-[2.45rem] lg:text-[3rem]"
              >
                {campaign.title}
              </HeadingTag>

              <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-ink-muted sm:text-base">
                {campaign.description}
              </p>

              <Link
                href={campaign.ctaHref}
                className="mt-7 inline-flex h-12 items-center gap-2.5 bg-wine px-7 text-xs font-medium uppercase tracking-[0.14em] text-primary-foreground transition-colors hover:bg-wine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <span>{campaign.ctaLabel}</span>
                <ArrowRight className="size-4" strokeWidth={1.7} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
