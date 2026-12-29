import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { ProductEditorForm } from "@/features/admin/components/product-editor-form";
import { getAdminProductById } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/guards";

export const metadata: Metadata = {
  title: "Editar producto",
};

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

async function EditProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [admin, { id }] = await Promise.all([requireAdmin(), params]);
  const { product, categories } = await getAdminProductById(id);

  if (!product) {
    notFound();
  }

  return (
    <AdminShell activeSection="productos" adminEmail={admin.email}>
      <ProductEditorForm
        mode="edit"
        categories={categories}
        product={product}
      />
    </AdminShell>
  );
}

export default function EditProductPage({ params }: EditProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1040px] px-6 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
        </div>
      }
    >
      <EditProductContent params={params} />
    </Suspense>
  );
}
