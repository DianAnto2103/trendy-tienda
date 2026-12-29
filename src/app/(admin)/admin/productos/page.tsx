import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { ProductsManager } from "@/features/admin/components/products-manager";
import { getAdminCatalogData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Productos",
};

async function AdminProductsContent() {
  const admin = await requireAdmin();
  const { categories, products } = await getAdminCatalogData();

  return (
    <AdminShell activeSection="productos" adminEmail={admin.email}>
      <ProductsManager categories={categories} products={products} />
    </AdminShell>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1380px] px-6 py-10">
          <div className="h-96 animate-pulse rounded-xl bg-white" />
        </div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
