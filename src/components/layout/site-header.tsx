"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { preloadSearch, prepareSearch, SearchPanel } from "@/components/layout/search-panel";
import { useCart } from "@/features/cart/cart-context";
import type { NavItem, SocialLink } from "@/types/home";

interface SiteHeaderProps {
  entry?: boolean;
  navItems: NavItem[];
  socialLinks: SocialLink[];
  searchSuggestions: string[];
  homeHref?: string;
  accountSlot: ReactNode;
}

const iconClass = "inline-flex size-11 cursor-pointer items-center justify-center text-wine motion-safe:transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-wine";

export function SiteHeader({
  entry = false,
  navItems,
  socialLinks,
  searchSuggestions,
  homeHref = "/",
  accountSlot,
}: SiteHeaderProps) {
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  const bagCount = useCart()?.totalItems ?? 0;
  const header = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const close = () => setPanel(null);

  useEffect(() => prepareSearch(), []);

  useEffect(() => {
    const bar = header.current?.previousElementSibling;
    if (!bar) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  function searchButton(visibility: string) {
    return (
      <button
        type="button"
        className={iconClass + " " + visibility}
        aria-label="Abrir búsqueda"
        aria-haspopup="dialog"
        aria-expanded={panel === "search"}
        onPointerEnter={preloadSearch}
        onFocus={preloadSearch}
        onClick={() => setPanel("search")}
      >
        <Search className="size-[22px]" strokeWidth={1.1} />
      </button>
    );
  }

  const menuOpen = panel === "menu";
  const toolbar = (
    <div
      data-trendy-bar
      className="border-b border-wine/[.08] bg-blush"
      onClickCapture={(event) => {
        if (menuOpen && event.target instanceof Element && event.target.closest("a")) close();
      }}
    >
      <div className="mx-auto grid h-[62px] max-w-[1600px] grid-cols-[auto_1fr_auto] items-center px-[30px] max-[340px]:px-4 min-[990px]:h-[78px] min-[990px]:grid-cols-[1fr_auto_1fr] min-[990px]:px-10">
        <div className={entry ? "flex" : "-ml-3 flex min-[990px]:-ml-5"}>
          {!entry && (
            <button
              type="button"
              className={iconClass}
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú de navegación"}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setPanel(menuOpen ? null : "menu")}
            >
              {menuOpen ? <X className="size-[22px]" strokeWidth={1.2} /> : (
                <svg aria-hidden width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor">
                  <path d="M1 1h18M1 9h18M1 17h18" />
                </svg>
              )}
            </button>
          )}
          {searchButton("min-[990px]:hidden")}
        </div>
        <BrandWordmark href={homeHref} className={"justify-self-center motion-safe:transition-transform" + (scrolled ? " scale-75" : "")} />
        <div className="-mr-1 flex items-center justify-end min-[990px]:-mr-3">
          {searchButton("max-[990px]:hidden")}
          {accountSlot}
          <Link
            href="/carrito"
            aria-label={`Abrir carrito de compras (${bagCount})`}
            className={iconClass + " relative"}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeLinejoin="round">
              <path d="M3 2.5h16l1 13a4 4 0 0 1-4 4.5H6a4 4 0 0 1-4-4.5z" />
              <path d="M6.5 2.5a4.5 5.5 0 0 0 9 0" />
            </svg>
            {bagCount > 0 && (
              <span aria-hidden="true" className="absolute bottom-1 right-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-wine px-1 text-[10px] font-semibold text-white">
                {bagCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <header ref={header} inert={menuOpen} className={"sticky top-0 z-40" + (menuOpen ? " invisible" : "")}>
        {toolbar}
      </header>
      {menuOpen && (
        <MobileDrawer header={header} navItems={navItems} socialLinks={socialLinks} onClose={close}>
          {toolbar}
        </MobileDrawer>
      )}
      {panel === "search" && <SearchPanel onClose={close} suggestions={searchSuggestions} />}
    </>
  );
}
