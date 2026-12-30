import { StoreShell } from "@/components/layout/store-shell";
import { Storefront } from "@/components/home/storefront";

export const metadata = {
  title: "Trendy Store",
  description: "Descubre ropa, calzado, juguetes y artículos de cuidado personal en Trendy Store.",
};

export default function TrendyStorePage() {
  return (
    <StoreShell>
      <h1 className="sr-only">Trendy Store</h1>
      <Storefront store="store" />
    </StoreShell>
  );
}
