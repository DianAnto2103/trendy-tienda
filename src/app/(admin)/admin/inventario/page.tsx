import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { InventoryManager } from "@/features/admin/components/inventory-manager";
import { getAdminCatalogData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Inventario",
};

async function AdminInventoryContent() {
  const admin = await requireAdmin();
  const { products } = await getAdminCatalogData();

  return (
    <AdminShell activeSection="inventario" adminEmail={admin.email}>
      <InventoryManager products={products} />
    </AdminShell>
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1380px] px-6 py-10">
          <div className="h-96 animate-pulse rounded-xl bg-white" />
        </div>
      }
    >
      <AdminInventoryContent />
    </Suspense>
  );
}
