import { SocialLinks } from "@/components/layout/social-links";
import type { AnnouncementConfig, SocialLink } from "@/types/home";

interface AnnouncementBarProps {
  config: AnnouncementConfig;
  socialLinks: SocialLink[];
}

export function AnnouncementBar({ config, socialLinks }: AnnouncementBarProps) {
  return (
    <div className="bg-blush border-b border-border/70">
      <div className="mx-auto grid min-h-[38px] max-w-[1600px] grid-cols-1 items-center px-4 py-1.5 sm:grid-cols-[1fr_auto_1fr] sm:px-[30px]">
        <div className="hidden sm:flex items-center">
          <SocialLinks links={socialLinks} iconClassName="size-[15px]" />
        </div>

        <p className="text-center text-[0.75rem] font-semibold tracking-[0.06em] text-wine sm:text-[0.8rem]">
          {config.message}
        </p>

        <div className="hidden sm:block" aria-hidden="true" />
      </div>
    </div>
  );
}
