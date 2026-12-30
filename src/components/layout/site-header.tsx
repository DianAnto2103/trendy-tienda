"use client";

import { useState, type ReactNode } from "react";
import { Menu, Search, ShoppingBag, User } from "lucide-react";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { SearchPanel } from "@/components/layout/search-panel";
import { BagPreviewDrawer } from "@/components/layout/bag-preview-drawer";
import { useCart } from "@/features/cart/cart-context";
import type { NavItem, SocialLink } from "@/types/home";

interface SiteHeaderProps {
  entry?: boolean;
  navItems: NavItem[];
  socialLinks: SocialLink[];
  searchSuggestions: string[];
  homeHref?: string;
  categoriesHref?: string;
  accountSlot?: ReactNode;
}

const iconClass = "inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-wine transition-colors hover:bg-blush-deep focus-visible:outline-2 focus-visible:outline-wine sm:size-10";

export function SiteHeader({
  entry = false,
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
        <div className="mx-auto grid h-16 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-3 sm:h-[78px] sm:px-[30px]">
          <div className="-ml-1.5 flex items-center">
            <button
              type="button"
              className={iconClass + (entry ? " md:hidden" : "")}
              aria-label="Abrir menú de navegación"
              aria-haspopup="dialog"
              aria-expanded={panel === "menu"}
              onClick={() => setPanel("menu")}
            >
              <Menu className="size-[22px]" strokeWidth={1.25} />
            </button>
            <button
              type="button"
              className={iconClass + " md:hidden"}
              aria-label="Abrir búsqueda"
              aria-haspopup="dialog"
              aria-expanded={panel === "search"}
              onClick={() => setPanel("search")}
            >
              <Search className="size-5" strokeWidth={1.25} />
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
              <Search className="size-5" strokeWidth={1.25} />
            </button>
            {accountSlot ?? (
              <a href="/login" aria-label="Iniciar sesión" className={iconClass}>
                <User className="size-5" strokeWidth={1.25} />
              </a>
            )}
            <button
              type="button"
              aria-label={`Abrir bolsa de compras (${bagCount})`}
              aria-haspopup="dialog"
              aria-expanded={cart?.isBagOpen ?? false}
              onClick={cart?.openBag}
              className={iconClass + " relative"}
            >
              <ShoppingBag className="size-5" strokeWidth={1.25} />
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
