import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, LogOut, ShieldCheck } from "lucide-react";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

export type AdminSection = "resumen" | "productos" | "pedidos" | "clientes";

interface AdminShellProps {
  activeSection: AdminSection;
  adminEmail: string;
  children: ReactNode;
}

const ADMIN_NAV_LINKS: Array<{
  id: AdminSection;
  label: string;
  href: string;
}> = [
  { id: "resumen", label: "Resumen", href: "/admin" },
  { id: "productos", label: "Productos y stock", href: "/admin/productos" },
  { id: "pedidos", label: "Pedidos", href: "/admin/pedidos" },
  { id: "clientes", label: "Clientes", href: "/admin/clientes" },
];

export function AdminShell({
  activeSection,
  adminEmail,
  children,
}: AdminShellProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-[68px] sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <BrandWordmark href="/admin" />
            <span className="inline-flex items-center gap-1 rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-wine">
              <ShieldCheck className="size-3.5" />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-xs text-ink-muted md:inline">
              {adminEmail}
            </span>
            <Link
              href="/maquillaje"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-ink transition-colors hover:bg-nude sm:text-sm"
            >
              <ArrowLeft className="size-3.5" />
              Ver tienda
            </Link>

            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="lg" className="h-9 px-3">
                <LogOut className="size-4" />
                Cerrar sesión
              </Button>
            </form>
          </div>
        </div>

        <nav
          aria-label="Navegación del panel administrativo"
          className="border-t border-border/60 bg-nude/40"
        >
          <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-10">
            {ADMIN_NAV_LINKS.map((item) => {
              const isActive = item.id === activeSection;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-wine text-primary-foreground"
                      : "text-ink-muted hover:bg-blush hover:text-wine"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        {children}
      </main>
    </>
  );
}
