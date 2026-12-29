"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, User } from "lucide-react";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { SearchPanel } from "@/components/layout/search-panel";
import { BagPreviewDrawer } from "@/components/layout/bag-preview-drawer";
import { useCart } from "@/features/cart/cart-context";
import type { NavItem, SocialLink } from "@/types/home";

interface SiteHeaderProps {
  navItems: NavItem[];
  socialLinks: SocialLink[];
  searchSuggestions: string[];
  homeHref?: string;
  categoriesHref?: string;
  accountSlot?: ReactNode;
}

const iconClass = "inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-wine transition-colors hover:bg-blush-deep focus-visible:outline-2 focus-visible:outline-wine sm:size-10";

function Stores() {
  const path = usePathname();
  return (
    <nav aria-label="Tiendas" className="ml-4 hidden items-center gap-5 text-sm text-wine md:flex">
      <Link
        href="/maquillaje"
        aria-current={path === "/maquillaje" ? "page" : undefined}
        className="decoration-1 underline-offset-8 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline"
      >
        Collection
      </Link>
      <span className="h-4 w-px bg-wine/20" aria-hidden="true" />
      <Link
        href="/store"
        aria-current={path === "/store" ? "page" : undefined}
        className="decoration-1 underline-offset-8 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline"
      >
        Store
      </Link>
    </nav>
  );
}

export function SiteHeader({
  navItems,
  socialLinks,
  searchSuggestions,
  homeHref = "/",
  categoriesHref = "/catalogo",
  accountSlot,
}: SiteHeaderProps) {
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  const cart = useCart();
  const bagCount = cart?.totalItems ?? 0;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-blush">
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-3 sm:h-[78px] sm:px-6 lg:px-10">
          <div className="-ml-1.5 flex items-center">
            <button
              type="button"
              className={iconClass}
              aria-label="Abrir menú de navegación"
              aria-haspopup="dialog"
              aria-expanded={panel === "menu"}
              onClick={() => setPanel("menu")}
            >
              <Menu className="size-[22px]" strokeWidth={1.5} />
            </button>
            <Suspense fallback={null}><Stores /></Suspense>
            <button
              type="button"
              className={iconClass + " md:hidden"}
              aria-label="Abrir búsqueda"
              aria-haspopup="dialog"
              aria-expanded={panel === "search"}
              onClick={() => setPanel("search")}
            >
              <Search className="size-5" strokeWidth={1.5} />
            </button>
          </div>
          <BrandWordmark href={homeHref} />
          <div className="-mr-1.5 flex items-center justify-end sm:gap-1.5">
            <button
              type="button"
              className={iconClass + " max-md:hidden"}
              aria-label="Abrir búsqueda"
              aria-haspopup="dialog"
              aria-expanded={panel === "search"}
              onClick={() => setPanel("search")}
            >
              <Search className="size-5" strokeWidth={1.5} />
            </button>
            {accountSlot ?? (
              <Link href="/login" aria-label="Iniciar sesión" className={iconClass}>
                <User className="size-5" strokeWidth={1.5} />
              </Link>
            )}
            <button
              type="button"
              aria-label={`Abrir bolsa de compras (${bagCount})`}
              aria-haspopup="dialog"
              aria-expanded={cart?.isBagOpen ?? false}
              onClick={cart?.openBag}
              className={iconClass + " relative"}
            >
              <ShoppingBag className="size-5" strokeWidth={1.5} />
              {bagCount > 0 ? (
                <span aria-hidden="true" className="absolute -right-0.5 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-wine px-1 text-[10px] font-semibold text-white">
                  {bagCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {panel === "search" ? (
        <SearchPanel onClose={() => setPanel(null)} suggestions={searchSuggestions} />
      ) : null}
      {panel === "menu" ? (
        <MobileDrawer navItems={navItems} socialLinks={socialLinks} onClose={() => setPanel(null)} />
      ) : null}
      {cart ? (
        <BagPreviewDrawer isOpen={cart.isBagOpen} onClose={cart.closeBag} categoriesHref={categoriesHref} />
      ) : null}
    </>
  );
}
