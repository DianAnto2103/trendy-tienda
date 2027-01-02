import type { Metadata } from "next";
import { StoreShell } from "@/components/layout/store-shell";
import { CartPage } from "@/features/cart/components/cart-page";

export const metadata: Metadata = {
  title: "Tu carrito",
  robots: { index: false, follow: false },
};

export default function ShoppingCartPage() {
  return (
    <StoreShell>
      <CartPage />
    </StoreShell>
  );
}
