"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { SocialLinks } from "@/components/layout/social-links";
import { cn } from "@/lib/utils";
import type { NavItem, SocialLink } from "@/types/home";

interface MobileDrawerProps {
  onClose: () => void;
  navItems: NavItem[];
  socialLinks: SocialLink[];
}

export function MobileDrawer({ onClose, navItems, socialLinks }: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Menú principal"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="m-0 h-dvh max-h-none w-[min(90vw,390px)] max-w-none bg-white p-0 text-ink backdrop:bg-ink/35 backdrop:backdrop-blur-[2px] animate-drawer-left"
    >
      <div className="flex h-full flex-col">
        <div className="flex min-h-16 items-center justify-between border-b border-border bg-blush px-6 text-wine">
          <span className="text-xs font-semibold uppercase tracking-[.16em]">Menú</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="-mr-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-blush-deep"
          >
            <X className="size-5" strokeWidth={1.5} />
          </button>
        </div>
        <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-6 py-3">
          <ul>
            {navItems.map((item) => {
              const isStore = item.id === "collection" || item.id === "store";
              return (
                <li key={item.id} className="border-b border-border/60 last:border-b-0">
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "group flex min-h-12 items-center justify-between gap-3 py-2 transition-colors hover:text-wine",
                      isStore && "py-4 font-serif text-2xl font-medium tracking-tight text-wine",
                      item.accent && "font-semibold text-wine"
                    )}
                  >
                    {item.label}
                    {isStore ? <ArrowUpRight aria-hidden className="size-5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.35} /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center justify-between border-t border-border px-6 py-4 text-sm text-wine">
          <Link href="/" onClick={onClose} className="underline-offset-4 hover:underline">Volver al inicio</Link>
          <SocialLinks links={socialLinks} iconClassName="size-[18px]" />
        </div>
      </div>
    </dialog>
  );
}
