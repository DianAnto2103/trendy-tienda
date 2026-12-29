import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { LOW_STOCK_LIMIT } from "@/features/admin/inventory";
import { getAdminDashboardMetrics } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

async function AdminDashboardContent() {
  const admin = await requireAdmin();
  const metrics = await getAdminDashboardMetrics();

  const cards = [
    {
      id: "productos",
      title: "Productos y stock",
      value: metrics.productsCount,
      detail: `${metrics.activeProductsCount} activos · ${metrics.lowStockCount} variantes con stock bajo (≤ ${LOW_STOCK_LIMIT})`,
      href: "/admin/productos",
      cta: "Gestionar catálogo",
      icon: Package,
    },
    {
      id: "pedidos",
      title: "Pedidos",
      value: metrics.ordersCount,
      detail: `${metrics.pendingOrdersCount} en curso o por atender`,
      href: "/admin/pedidos",
      cta: "Ver pedidos",
      icon: ShoppingBag,
    },
    {
      id: "clientes",
      title: "Clientes registrados",
      value: metrics.customersCount,
      detail: "Cuentas con rol cliente registradas",
      href: "/admin/clientes",
      cta: "Ver clientes",
      icon: Users,
    },
  ];

  return (
    <AdminShell activeSection="resumen" adminEmail={admin.email}>
      <div className="border-b border-border pb-6">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-rose">
          Portal de administrador
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-wine">
          Bienvenido, {admin.profile.full_name || admin.email}
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Resumen general en tiempo real de productos, inventario, pedidos y clientes.
        </p>
      </div>

      {metrics.lowStockCount > 0 ? (
        <div
          role="status"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-wine/20 bg-blush px-4 py-3 text-sm text-wine"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              Hay <strong>{metrics.lowStockCount}</strong> variantes activas con stock
              bajo ({LOW_STOCK_LIMIT} unidades o menos).
            </span>
          </div>
          <Link
            href="/admin/inventario?stock=low"
            className="font-medium underline underline-offset-4"
          >
            Revisar stock
          </Link>
        </div>
      ) : null}

      <section
        aria-label="Métricas principales"
        className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-lg border border-border bg-white p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-ink-muted">
                    {card.title}
                  </span>
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-blush text-wine">
                    <Icon className="size-4" />
                  </span>
                </div>
                <p className="mt-3 font-serif text-4xl font-medium text-wine">
                  {card.value}
                </p>
                <p className="mt-1.5 text-xs text-ink-muted">{card.detail}</p>
              </div>

              <div className="mt-5 border-t border-border/70 pt-4">
                <Link
                  href={card.href}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-wine hover:underline"
                >
                  {card.cta}
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </section>
    </AdminShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-64 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
