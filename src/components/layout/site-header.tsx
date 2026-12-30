"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search, User } from "lucide-react";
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

const iconClass = "inline-flex size-11 cursor-pointer items-center justify-center text-wine motion-safe:transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-wine";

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
  const header = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const bar = header.current?.previousElementSibling;
    if (!bar) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header ref={header} className="sticky top-0 z-40 border-b border-wine/[.08] bg-blush">
        <div className="mx-auto grid h-[62px] max-w-[1600px] grid-cols-[auto_1fr_auto] items-center px-[30px] max-[340px]:px-4 min-[990px]:h-[78px] min-[990px]:grid-cols-[1fr_auto_1fr] min-[990px]:px-10">
          <div className={entry ? "flex" : "-ml-3 flex min-[990px]:-ml-5"}>
            {!entry && (
              <button
                type="button"
                className={iconClass}
                aria-label="Abrir menú de navegación"
                aria-haspopup="dialog"
                aria-expanded={panel === "menu"}
                onClick={() => setPanel("menu")}
              >
                <svg aria-hidden width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor"><path d="M1 1h18M1 9h18M1 17h18" /></svg>
              </button>
            )}
            <button
              type="button"
              className={iconClass + " min-[990px]:hidden"}
              aria-label="Abrir búsqueda"
              aria-haspopup="dialog"
              aria-expanded={panel === "search"}
              onClick={() => setPanel("search")}
            >
              <Search className="size-[22px]" strokeWidth={1.1} />
            </button>
          </div>
          <BrandWordmark href={homeHref} className={"justify-self-center motion-safe:transition-transform" + (scrolled ? " scale-75" : "")} />
          <div className="-mr-1 flex items-center justify-end min-[990px]:-mr-3">
            <button
              type="button"
              className={iconClass + " max-[990px]:hidden"}
              aria-label="Abrir búsqueda"
              aria-haspopup="dialog"
              aria-expanded={panel === "search"}
              onClick={() => setPanel("search")}
            >
              <Search className="size-[22px]" strokeWidth={1.1} />
            </button>
            {accountSlot ?? (
              <a href="/login" aria-label="Iniciar sesión" className={iconClass}>
                <User className="size-5" strokeWidth={1.25} />
              </a>
            )}
            <button
              type="button"
              aria-label={`Abrir carrito de compras (${bagCount})`}
              aria-haspopup="dialog"
              aria-expanded={cart?.isBagOpen ?? false}
              onClick={cart?.openBag}
              className={iconClass + " relative"}
            >
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeLinejoin="round">
                <path d="M3 2.5h16l1 13a4 4 0 0 1-4 4.5H6a4 4 0 0 1-4-4.5z" />
                <path d="M6.5 2.5a4.5 5.5 0 0 0 9 0" />
              </svg>
              {bagCount > 0 ? (
                <span aria-hidden="true" className="absolute bottom-1 right-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-wine px-1 text-[10px] font-semibold text-white">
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
