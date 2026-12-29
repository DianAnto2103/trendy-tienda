import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { CustomersManager } from "@/features/admin/components/customers-manager";
import { getAdminCustomersData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Clientes",
};

async function AdminCustomersContent() {
  const admin = await requireAdmin();
  const customers = await getAdminCustomersData();

  return (
    <AdminShell activeSection="clientes" adminEmail={admin.email}>
      <div className="mb-6 border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-rose">
          Comunidad
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-wine">
          Clientes ({customers.length})
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Consulta las cuentas registradas, su rol y el resumen de sus pedidos.
        </p>
      </div>

      <CustomersManager customers={customers} />
    </AdminShell>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-72 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <AdminCustomersContent />
    </Suspense>
  );
}
