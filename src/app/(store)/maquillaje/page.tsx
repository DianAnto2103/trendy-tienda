import Link from "next/link";
import { CollectionCampaigns } from "@/components/home/collection-campaigns";
import { PromoCampaignBanner } from "@/components/home/promo-campaign-banner";
import { Storefront } from "@/components/home/storefront";
import { ENTRY_NAV_ITEMS, PROMO_CAMPAIGN } from "@/data/home";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = { title: "Trendy Collection" };

export default function MaquillajeHomePage() {
  const preview = !isSupabaseConfigured();
  return (
    <div id="inicio">
      <h1 className="sr-only">Trendy Collection</h1>
      {preview ? (
        <>
          <nav aria-label="Colecciones" className="flex flex-wrap justify-center gap-x-4 gap-y-2 px-3 py-4 text-xs font-semibold sm:gap-x-10 sm:text-sm">
            {ENTRY_NAV_ITEMS.filter((item) => item.href.includes("coleccion=")).map((item) => (
              <Link key={item.id} href={item.href} className={item.accent ? "text-[#b31f48] hover:underline" : "hover:underline"}>
                {item.label}
              </Link>
            ))}
          </nav>
          <CollectionCampaigns />
        </>
      ) : (
        <PromoCampaignBanner campaign={{ ...PROMO_CAMPAIGN, ctaHref: "/catalogo?tienda=collection" }} />
      )}
      <Storefront store="collection" />
    </div>
  );
}
