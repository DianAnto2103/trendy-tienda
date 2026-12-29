import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { CollectionsManager } from "@/features/admin/components/collections-manager";
import { getAdminCatalogData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Colecciones",
};

async function AdminCollectionsContent() {
  const admin = await requireAdmin();
  const { categories, products } = await getAdminCatalogData();

  return (
    <AdminShell activeSection="colecciones" adminEmail={admin.email}>
      <CollectionsManager categories={categories} products={products} />
    </AdminShell>
  );
}

export default function AdminCollectionsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1380px] px-6 py-10">
          <div className="h-96 animate-pulse rounded-xl bg-white" />
        </div>
      }
    >
      <AdminCollectionsContent />
    </Suspense>
  );
}
