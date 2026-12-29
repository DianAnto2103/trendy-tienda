import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { ProductEditorForm } from "@/features/admin/components/product-editor-form";
import { getAdminCatalogData } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Agregar producto",
};

async function NewProductContent() {
  const admin = await requireAdmin();
  const { categories } = await getAdminCatalogData();

  return (
    <AdminShell activeSection="productos" adminEmail={admin.email}>
      <ProductEditorForm mode="create" categories={categories} />
    </AdminShell>
  );
}

export default function NewProductPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1040px] px-6 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
        </div>
      }
    >
      <NewProductContent />
    </Suspense>
  );
}
