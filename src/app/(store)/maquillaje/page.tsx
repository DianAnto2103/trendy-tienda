import { CollectionCampaigns } from "@/components/home/collection-campaigns";
import { Storefront } from "@/components/home/storefront";

export const metadata = { title: "Trendy Collection" };

export default function MaquillajeHomePage() {
  return (
    <div id="inicio">
      <h1 className="sr-only">Trendy Collection</h1>
      <CollectionCampaigns />
      <Storefront store="collection" />
    </div>
  );
}
