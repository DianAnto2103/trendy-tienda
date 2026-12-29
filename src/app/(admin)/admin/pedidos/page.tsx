import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { OrdersManager } from "@/features/admin/components/orders-manager";
import { getAdminOrdersData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Pedidos",
};

async function AdminOrdersContent() {
  const admin = await requireAdmin();
  const orders = await getAdminOrdersData();

  return (
    <AdminShell activeSection="pedidos" adminEmail={admin.email}>
      <div className="mb-6 border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-rose">
          Gestión de ventas
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-wine">
          Pedidos ({orders.length})
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Revisa todos los pedidos de la tienda y actualiza su estado de despacho y pago.
        </p>
      </div>

      <OrdersManager orders={orders} />
    </AdminShell>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-72 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
