import { Suspense } from "react";
import { PromoCampaignBanner } from "@/components/home/promo-campaign-banner";
import { CategoryGrid } from "@/components/home/category-grid";
import { BrandValuesStrip } from "@/components/home/brand-values-strip";
import { FeaturedProductsStrip } from "@/features/catalog/components/featured-products-strip";
import { BRAND_VALUES, CATEGORIES, PROMO_CAMPAIGN } from "@/data/home";

export default function MaquillajeHomePage() {
  return (
    <div id="inicio" className="scroll-mt-20">
      <PromoCampaignBanner campaign={PROMO_CAMPAIGN} isHero />
      <CategoryGrid categories={CATEGORIES} />
      <Suspense fallback={null}>
        <FeaturedProductsStrip />
      </Suspense>
      <BrandValuesStrip items={BRAND_VALUES} />
    </div>
  );
}
