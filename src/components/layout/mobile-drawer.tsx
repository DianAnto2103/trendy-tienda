"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { SocialLinks } from "@/components/layout/social-links";
import { cn } from "@/lib/utils";
import type { NavItem, SocialLink } from "@/types/home";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: NavItem[];
  socialLinks: SocialLink[];
  onSelectUpcoming?: (label: string) => void;
}

export function MobileDrawer({
  isOpen,
  onClose,
  navItems,
  socialLinks,
  onSelectUpcoming,
}: MobileDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menú principal"
    >
      {/* Fondo superpuesto */}
      <button
        type="button"
        aria-label="Cerrar menú"
        onClick={onClose}
        className="fixed inset-0 bg-[#2b151b]/35 backdrop-blur-[1px] animate-overlay-in cursor-pointer"
      />

      {/* Panel lateral */}
      <aside className="relative z-10 flex h-full w-[min(86vw,340px)] flex-col bg-white border-r border-border animate-drawer-left">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <span className="font-serif text-xl font-semibold tracking-[-0.02em] text-wine">
            Trendy
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="inline-flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-blush hover:text-wine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </div>

        <nav
          aria-label="Navegación principal"
          className="flex-1 overflow-y-auto px-5 py-6"
        >
          <ul className="flex flex-col">
            {navItems.map((item) => (
              <li
                key={item.id}
                className="border-b border-border/60 last:border-b-0"
              >
                <Link
                  href={item.href}
                  onClick={() => {
                    onClose();
                    if (item.isUpcoming && onSelectUpcoming) {
                      onSelectUpcoming(item.label);
                    }
                  }}
                  className={cn(
                    "flex items-center justify-between py-3.5 text-[0.98rem] font-normal tracking-[0.01em] transition-colors hover:text-wine focus-visible:outline-none focus-visible:text-wine",
                    item.accent
                      ? "font-medium text-wine"
                      : "text-foreground"
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="rounded-full bg-blush px-2.5 py-0.5 text-[0.68rem] font-medium uppercase tracking-[0.06em] text-wine">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center justify-between border-t border-border bg-blush px-5 py-4">
          <SocialLinks links={socialLinks} iconClassName="size-[18px]" />
          <span className="text-xs text-ink-muted">Vista previa</span>
        </div>
      </aside>
    </div>
  );
}
