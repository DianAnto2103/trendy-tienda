import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { EntryShowcase } from "@/components/home/entry-showcase";
import {
  ANNOUNCEMENT_CONFIG,
  ENTRY_HERO_BANNERS,
  SOCIAL_LINKS,
} from "@/data/home";

export default function EntryPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <AnnouncementBar
        config={ANNOUNCEMENT_CONFIG}
        socialLinks={SOCIAL_LINKS}
      />

      <header className="sticky top-0 z-40 border-b border-border/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-center px-4 sm:h-[68px] sm:px-6 lg:px-10">
          <BrandWordmark href="/" />
        </div>
      </header>

      <main className="flex-1 bg-white">
        <EntryShowcase banners={ENTRY_HERO_BANNERS} />
      </main>
    </div>
  );
}
