"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { SocialLinks } from "@/components/layout/social-links";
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
      className="m-0 h-dvh max-h-none w-[min(calc(100vw-40px),400px)] max-w-none bg-blush p-0 text-wine backdrop:bg-wine/25 animate-drawer-left"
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
        <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto py-[30px]">
          <ul>
            {navItems.map((item) => (
              <li key={item.id}>
                <Link href={item.href} onClick={onClose}
                  className="flex min-h-12 items-center px-[30px] py-[11px] text-lg leading-[1.3] hover:bg-wine/5 focus-visible:bg-wine/5">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-between bg-wine/5 px-[30px] py-5 text-sm text-wine">
          <Link href="/" onClick={onClose} className="underline-offset-4 hover:underline">Volver al inicio</Link>
          <SocialLinks links={socialLinks} iconClassName="size-[18px]" />
        </div>
      </div>
    </dialog>
  );
}
