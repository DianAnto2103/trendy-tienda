"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Boxes,
  ExternalLink,
  FolderKanban,
  Home,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

export type AdminSection =
  | "resumen"
  | "productos"
  | "colecciones"
  | "inventario"
  | "pedidos"
  | "clientes";

interface AdminShellProps {
  activeSection: AdminSection;
  adminEmail: string;
  children: ReactNode;
}

const PRODUCT_SUB_LINKS: Array<{
  id: AdminSection;
  label: string;
  href: string;
  icon: typeof FolderKanban;
}> = [
  {
    id: "colecciones",
    label: "Colecciones",
    href: "/admin/colecciones",
    icon: FolderKanban,
  },
  {
    id: "inventario",
    label: "Inventario",
    href: "/admin/inventario",
    icon: Boxes,
  },
];

export function AdminShell({
  activeSection,
  adminEmail,
  children,
}: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isProductsGroupActive =
    activeSection === "productos" ||
    activeSection === "colecciones" ||
    activeSection === "inventario";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#f3f3f3] text-[#303030]">
      {/* Marca superior */}
      <div className="flex h-14 items-center justify-between border-b border-[#e3e3e3] px-4">
        <Link
          href="/admin"
          className="flex items-center gap-2 font-serif text-lg font-semibold tracking-tight text-wine"
        >
          <span className="inline-flex size-7 items-center justify-center rounded-md bg-wine text-xs font-bold text-white">
            T
          </span>
          <span>Trendy Admin</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Cerrar menú"
          className="inline-flex size-8 items-center justify-center rounded-md text-[#616161] hover:bg-[#e7e7e7] lg:hidden cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Navegación principal */}
      <nav
        aria-label="Menú administrativo"
        className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3 text-[13.5px]"
      >
        <Link
          href="/admin"
          onClick={() => setMobileMenuOpen(false)}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium transition-colors",
            activeSection === "resumen"
              ? "bg-white text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-[#4a4a4a] hover:bg-[#e9e9e9]"
          )}
        >
          <Home className="size-4 shrink-0" strokeWidth={1.8} />
          <span>Inicio</span>
        </Link>

        <Link
          href="/admin/pedidos"
          onClick={() => setMobileMenuOpen(false)}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium transition-colors",
            activeSection === "pedidos"
              ? "bg-white text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-[#4a4a4a] hover:bg-[#e9e9e9]"
          )}
        >
          <ShoppingBag className="size-4 shrink-0" strokeWidth={1.8} />
          <span>Pedidos</span>
        </Link>

        {/* Grupo Productos */}
        <div className="pt-0.5">
          <Link
            href="/admin/productos"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium transition-colors",
              activeSection === "productos"
                ? "bg-white text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : isProductsGroupActive
                  ? "text-[#1a1a1a] hover:bg-[#e9e9e9]"
                  : "text-[#4a4a4a] hover:bg-[#e9e9e9]"
            )}
          >
            <Package className="size-4 shrink-0" strokeWidth={1.8} />
            <span>Productos</span>
          </Link>

          <div className="mt-0.5 space-y-0.5 pl-6">
            {PRODUCT_SUB_LINKS.map((sub) => {
              const active = activeSection === sub.id;
              return (
                <Link
                  key={sub.id}
                  href={sub.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                    active
                      ? "bg-white font-semibold text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                      : "text-[#5c5c5c] hover:bg-[#e9e9e9] hover:text-[#1a1a1a]"
                  )}
                >
                  <span>{sub.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <Link
          href="/admin/clientes"
          onClick={() => setMobileMenuOpen(false)}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium transition-colors",
            activeSection === "clientes"
              ? "bg-white text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-[#4a4a4a] hover:bg-[#e9e9e9]"
          )}
        >
          <Users className="size-4 shrink-0" strokeWidth={1.8} />
          <span>Clientes</span>
        </Link>

        {/* Canales de ventas */}
        <div className="pt-5">
          <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
            Canales de ventas
          </p>
          <Link
            href="/maquillaje"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-[#4a4a4a] transition-colors hover:bg-[#e9e9e9]"
          >
            <span className="flex items-center gap-2.5">
              <ExternalLink className="size-4 shrink-0" strokeWidth={1.8} />
              <span>Tienda online</span>
            </span>
          </Link>
        </div>
      </nav>

      {/* Pie del sidebar */}
      <div className="border-t border-[#e3e3e3] p-3">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#1a1a1a]">
              Trendy Store
            </p>
            <p className="truncate text-[11px] text-[#616161]">{adminEmail}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-[#616161] transition-colors hover:bg-[#f3f3f3] hover:text-destructive cursor-pointer"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f7f7f7] text-[#303030]">
      {/* Sidebar fijo en escritorio */}
      <aside className="hidden w-[236px] shrink-0 border-r border-[#e3e3e3] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Drawer móvil */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/35 cursor-pointer"
          />
          <aside className="relative z-10 h-full w-[256px] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Contenido principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior móvil */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#e3e3e3] bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menú"
            className="inline-flex size-9 items-center justify-center rounded-lg text-[#303030] hover:bg-[#f3f3f3] cursor-pointer"
          >
            <Menu className="size-5" />
          </button>
          <span className="font-serif text-base font-semibold text-wine">
            Trendy Admin
          </span>
          <Link
            href="/maquillaje"
            className="text-xs font-medium text-wine hover:underline"
          >
            Ver tienda
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
