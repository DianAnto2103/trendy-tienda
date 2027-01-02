"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { SocialLinks } from "@/components/layout/social-links";
import type { NavItem, SocialLink } from "@/types/home";

interface MobileDrawerProps {
  header: RefObject<HTMLElement | null>;
  children: ReactNode;
  onClose: () => void;
  navItems: NavItem[];
  socialLinks: SocialLink[];
}

export function MobileDrawer({ header, children, onClose, navItems, socialLinks }: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    // La barra de anuncio puede haberse desplazado antes de abrir el menú.
    function alignHeader() {
      const top = header.current?.getBoundingClientRect().top ?? 0;
      dialogRef.current?.style.setProperty("padding-top", Math.max(0, top) + "px");
    }
    alignHeader();
    document.body.style.overflow = "hidden";
    dialog.showModal();
    window.addEventListener("resize", alignHeader);
    return () => {
      window.removeEventListener("resize", alignHeader);
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, [header]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Menú principal"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <div className="flex h-full flex-col">
        {children}
        <div className="min-h-0 flex-1 bg-black/40" onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}>
          <div className="flex h-full w-[min(calc(100vw-40px),400px)] flex-col bg-white animate-drawer-left">
            <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto overscroll-contain py-[30px]">
              <ul>
                {navItems.map((item) => (
                  <li key={item.id}>
                    <Link href={item.href} onClick={onClose}
                      className="flex min-h-12 items-center px-[30px] py-[11px] text-lg leading-[1.3] hover:bg-ink/5 focus-visible:bg-ink/5">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <SocialLinks links={socialLinks} className="gap-3 bg-ink/5 px-[30px] py-5" iconClassName="size-[18px]" />
          </div>
        </div>
      </div>
    </dialog>
  );
}
