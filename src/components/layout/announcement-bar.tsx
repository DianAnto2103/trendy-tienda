import { SocialLinks } from "@/components/layout/social-links";
import type { AnnouncementConfig, SocialLink } from "@/types/home";

interface AnnouncementBarProps {
  config: AnnouncementConfig;
  socialLinks: SocialLink[];
}

export function AnnouncementBar({ config, socialLinks }: AnnouncementBarProps) {
  return (
    <div role="region" aria-label="Anuncio" className="border-b border-wine/[.08] bg-blush">
      <div className="mx-auto grid min-h-[38px] max-w-[1600px] grid-cols-1 items-center px-4 py-1.5 min-[990px]:grid-cols-[1fr_auto_1fr] min-[990px]:px-[26px]">
        <div className="hidden min-[990px]:flex items-center">
          <SocialLinks links={socialLinks} iconClassName="size-[15px]" />
        </div>

        <p className="text-center text-xs font-semibold leading-[1.3] tracking-[1px] text-wine min-[750px]:text-[13px]">
          {config.message}
        </p>

        <div className="hidden min-[990px]:block" aria-hidden="true" />
      </div>
    </div>
  );
}
