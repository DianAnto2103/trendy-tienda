import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { ProductsManager } from "@/features/admin/components/products-manager";
import { getAdminCatalogData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Productos y stock",
};

async function AdminProductsContent() {
  const admin = await requireAdmin();
  const { categories, products } = await getAdminCatalogData();

  return (
    <AdminShell activeSection="productos" adminEmail={admin.email}>
      <div className="mb-6 border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-rose">
          Catálogo e inventario
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-wine">
          Productos y stock
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Crea, edita y elimina productos, tonos/variantes y existencias en tiempo real.
        </p>
      </div>

      <ProductsManager categories={categories} products={products} />
    </AdminShell>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-72 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
