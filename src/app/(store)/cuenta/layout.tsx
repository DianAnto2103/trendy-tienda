import { Suspense } from "react";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  AccountNavButton,
  AccountNavFallback,
} from "@/features/auth/components/account-nav-button";
import {
  ANNOUNCEMENT_CONFIG,
  ENTRY_NAV_ITEMS,
  FOOTER_COLUMNS,
  FOOTER_LEGAL_LINKS,
  NEWSLETTER_CONFIG,
  SEARCH_SUGGESTIONS,
  SOCIAL_LINKS,
} from "@/data/home";

export default function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AnnouncementBar
        config={ANNOUNCEMENT_CONFIG}
        socialLinks={SOCIAL_LINKS}
      />

      <SiteHeader
        navItems={ENTRY_NAV_ITEMS}
        socialLinks={SOCIAL_LINKS}
        searchSuggestions={SEARCH_SUGGESTIONS}
        homeHref="/maquillaje"
        categoriesHref="/maquillaje#categorias"
        accountSlot={
          <Suspense fallback={<AccountNavFallback />}>
            <AccountNavButton />
          </Suspense>
        }
      />

      <main className="flex-1">{children}</main>

      <SiteFooter
        columns={FOOTER_COLUMNS}
        newsletter={NEWSLETTER_CONFIG}
        socialLinks={SOCIAL_LINKS}
        legalLinks={FOOTER_LEGAL_LINKS}
      />
    </div>
  );
}
