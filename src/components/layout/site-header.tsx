"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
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

export function SiteHeader({
  navItems,
  socialLinks,
  searchSuggestions,
  homeHref = "#inicio",
  categoriesHref = "#categorias",
  accountSlot,
}: SiteHeaderProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [localBagOpen, setLocalBagOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const cart = useCart();

  const isBagOpen = cart ? cart.isBagOpen : localBagOpen;
  const openBag = () => (cart ? cart.openBag() : setLocalBagOpen(true));
  const closeBag = () => (cart ? cart.closeBag() : setLocalBagOpen(false));
  const bagCount = cart?.totalItems ?? 0;

  const toggleSearch = () => {
    setIsSearchOpen((prev) => !prev);
    setNotice(null);
  };

  const showUpcomingNotice = (label: string) => {
    setNotice(
      `La sección “${label}” estará disponible en la siguiente etapa del proyecto.`
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-border/80">
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:h-[68px] sm:px-6 lg:px-10">
          {/* Izquierda: Menú hamburguesa */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={isDrawerOpen}
              className="inline-flex size-10 -ml-2 items-center justify-center rounded-full text-wine transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <Menu className="size-[22px]" strokeWidth={1.6} />
            </button>
          </div>

          {/* Centro: Logotipo tipográfico */}
          <div className="flex items-center justify-center">
            <BrandWordmark href={homeHref} />
          </div>

          {/* Derecha: Búsqueda, Usuario, Bolsa */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-1.5">
            <button
              type="button"
              onClick={toggleSearch}
              aria-label={isSearchOpen ? "Cerrar búsqueda" : "Abrir búsqueda"}
              aria-expanded={isSearchOpen}
              className="inline-flex size-9 sm:size-10 items-center justify-center rounded-full text-wine transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <Search className="size-[19px]" strokeWidth={1.6} />
            </button>

            {accountSlot ?? (
              <Link
                href="/login"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Cuenta de usuario"
                className="inline-flex size-9 sm:size-10 items-center justify-center rounded-full text-wine transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <User className="size-[19px]" strokeWidth={1.6} />
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                setIsSearchOpen(false);
                openBag();
              }}
              aria-label={`Abrir bolsa de compras (${bagCount} productos)`}
              className="relative inline-flex size-9 sm:size-10 items-center justify-center rounded-full text-wine transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <ShoppingBag className="size-[19px]" strokeWidth={1.6} />
              <span
                aria-hidden="true"
                className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-blush-deep text-[0.62rem] font-semibold leading-none text-wine"
              >
                {bagCount}
              </span>
            </button>
          </div>
        </div>

        <SearchPanel
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          suggestions={searchSuggestions}
        />

        {notice ? (
          <div
            role="status"
            className="border-t border-border/70 bg-blush/90 animate-slide-down-soft"
          >
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2 text-xs text-wine sm:px-6 lg:px-10">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Cerrar aviso"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-blush-deep cursor-pointer"
              >
                <X className="size-3.5" strokeWidth={1.7} />
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={navItems}
        socialLinks={socialLinks}
        onSelectUpcoming={showUpcomingNotice}
      />

      <BagPreviewDrawer
        isOpen={isBagOpen}
        onClose={closeBag}
        categoriesHref={categoriesHref}
      />
    </>
  );
}
