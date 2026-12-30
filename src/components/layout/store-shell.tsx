import { Poppins } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import {
  AccountNavButton,
  AccountNavFallback,
} from "@/features/auth/components/account-nav-button";
import {
  ANNOUNCEMENT_CONFIG,
  ENTRY_NAV_ITEMS,
  FOOTER_COLUMNS,
  FOOTER_LEGAL_LINKS,
  SEARCH_SUGGESTIONS,
  SOCIAL_LINKS,
} from "@/data/home";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export function StoreShell({ children, entry = false }: { children: ReactNode; entry?: boolean }) {
  return (
    <div className={`${poppins.className} flex min-h-screen flex-col bg-background [--blush:#fff3ef] [--wine:#852c42]`}>
      <AnnouncementBar
        config={isSupabaseConfigured() ? ANNOUNCEMENT_CONFIG : { message: "Vista previa · Compras y promociones simuladas" }}
        socialLinks={SOCIAL_LINKS}
      />

      <SiteHeader
        entry={entry}
        navItems={ENTRY_NAV_ITEMS}
        socialLinks={SOCIAL_LINKS}
        searchSuggestions={SEARCH_SUGGESTIONS}
        homeHref="/"
        categoriesHref="/catalogo"
        accountSlot={
          <Suspense fallback={<AccountNavFallback />}>
            <AccountNavButton />
          </Suspense>
        }
      />

      <main className="flex-1">{children}</main>

      {!entry ? (
        <SiteFooter
          columns={FOOTER_COLUMNS}
          socialLinks={SOCIAL_LINKS}
          legalLinks={FOOTER_LEGAL_LINKS}
        />
      ) : null}
    </div>
  );
}
