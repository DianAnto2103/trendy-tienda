"use client";

import { useActionState, useState } from "react";
import { Download, FileSpreadsheet, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createCategoryAction,
  createProductAction,
  createVariantAction,
  deleteProductAction,
  deleteVariantAction,
  importProductsCsvAction,
  updateProductAction,
  updateVariantStockAction,
  type AdminActionState,
} from "@/features/admin/actions";
import type { ProductWithVariants } from "@/features/admin/queries";
import type {
  CategoryRow,
  ProductStatus,
  ProductVariantRow,
} from "@/types/database";

interface ProductsManagerProps {
  categories: CategoryRow[];
  products: ProductWithVariants[];
}

const INITIAL_STATE: AdminActionState = {};

const STATUS_LABELS: Record<ProductStatus, string> = {
  active: "Activo",
  draft: "Borrador",
  archived: "Archivado",
};

function formatPriceInput(cents: number | null): string {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2);
}

function ActionFeedback({ state }: { state: AdminActionState }) {
  if (state.error) {
    return (
      <p
        role="alert"
        className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
      >
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p
        role="status"
        className="rounded-md border border-wine/20 bg-blush px-3 py-2 text-xs text-wine"
      >
        {state.success}
      </p>
    );
  }
  return null;
}

function VariantRowEditor({
  variant,
  basePriceCents,
}: {
  variant: ProductVariantRow;
  basePriceCents: number;
}) {
  const [updateState, updateAction, isUpdating] = useActionState(
    updateVariantStockAction,
    INITIAL_STATE
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteVariantAction,
    INITIAL_STATE
  );

  return (
    <div className="rounded-md border border-border/80 bg-nude/40 p-3">
      <form
        action={updateAction}
        className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
      >
        <input type="hidden" name="variantId" value={variant.id} />

        <div className="sm:col-span-4">
          <div className="flex items-center gap-2">
            {variant.shade_hex ? (
              <span
                className="inline-block size-3.5 shrink-0 rounded-full border border-border"
                style={{ backgroundColor: variant.shade_hex }}
                title={variant.shade_hex}
              />
            ) : null}
            <span className="text-sm font-medium text-ink">{variant.name}</span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {variant.sku ? `SKU: ${variant.sku}` : "Sin SKU"}
            {variant.presentation ? ` · ${variant.presentation}` : ""}
          </p>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`stock-${variant.id}`}
            className="block text-[11px] font-medium text-ink-muted"
          >
            Stock
          </label>
          <input
            id={`stock-${variant.id}`}
            name="stock"
            type="number"
            min={0}
            step={1}
            defaultValue={variant.stock_quantity}
            required
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`price-${variant.id}`}
            className="block text-[11px] font-medium text-ink-muted"
          >
            Precio (S/)
          </label>
          <input
            id={`price-${variant.id}`}
            name="price"
            type="number"
            min={0}
            step="0.01"
            defaultValue={formatPriceInput(variant.price_cents)}
            placeholder={formatPriceInput(basePriceCents)}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`active-${variant.id}`}
            className="block text-[11px] font-medium text-ink-muted"
          >
            Estado
          </label>
          <select
            id={`active-${variant.id}`}
            name="isActive"
            defaultValue={variant.is_active ? "true" : "false"}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="true">Activa</option>
            <option value="false">Oculta</option>
          </select>
        </div>

        <div className="flex items-center gap-2 sm:col-span-2 sm:justify-end">
          <Button type="submit" size="sm" disabled={isUpdating} className="h-9 px-3">
            {isUpdating ? "..." : "Guardar"}
          </Button>
        </div>
      </form>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex-1">
          <ActionFeedback state={updateState.error || updateState.success ? updateState : deleteState} />
        </div>
        <form action={deleteAction}>
          <input type="hidden" name="variantId" value={variant.id} />
          <Button
            type="submit"
            variant="ghost"
            size="xs"
            disabled={isDeleting}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
            Quitar variante
          </Button>
        </form>
      </div>
    </div>
  );
}

function ProductCardEditor({
  product,
  categories,
}: {
  product: ProductWithVariants;
  categories: CategoryRow[];
}) {
  const [updateState, updateAction, isUpdating] = useActionState(
    updateProductAction,
    INITIAL_STATE
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteProductAction,
    INITIAL_STATE
  );
  const [variantState, createVariantFormAction, isCreatingVariant] =
    useActionState(createVariantAction, INITIAL_STATE);
  const [showAddVariant, setShowAddVariant] = useState(false);

  const totalStock = product.variants.reduce(
    (sum, v) => sum + (v.is_active ? v.stock_quantity : 0),
    0
  );

  return (
    <article className="rounded-lg border border-border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl font-medium text-wine">
              {product.name}
            </h3>
            <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-wine">
              {STATUS_LABELS[product.status]}
            </span>
            {product.is_featured ? (
              <span className="rounded-full bg-nude px-2.5 py-0.5 text-xs font-medium text-ink">
                Destacado
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Slug: <code>{product.slug}</code> · Categoría:{" "}
            {product.category_name ?? "Sin categoría"} · Stock total activo:{" "}
            <strong className="text-ink">{totalStock}</strong>
          </p>
        </div>

        <form action={deleteAction}>
          <input type="hidden" name="productId" value={product.id} />
          <Button
            type="submit"
            variant="destructive"
            size="sm"
            disabled={isDeleting}
          >
            <Trash2 className="size-3.5" />
            {isDeleting ? "Eliminando..." : "Eliminar"}
          </Button>
        </form>
      </div>

      <form
        action={updateAction}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
      >
        <input type="hidden" name="productId" value={product.id} />

        <div className="sm:col-span-3">
          <label
            htmlFor={`prod-name-${product.id}`}
            className="block text-xs font-medium text-ink"
          >
            Nombre
          </label>
          <input
            id={`prod-name-${product.id}`}
            name="name"
            type="text"
            required
            defaultValue={product.name}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor={`prod-cat-${product.id}`}
            className="block text-xs font-medium text-ink"
          >
            Categoría
          </label>
          <select
            id={`prod-cat-${product.id}`}
            name="categoryId"
            defaultValue={product.category_id ?? ""}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Sin categoría</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`prod-price-${product.id}`}
            className="block text-xs font-medium text-ink"
          >
            Precio base (S/)
          </label>
          <input
            id={`prod-price-${product.id}`}
            name="price"
            type="number"
            min={0}
            step="0.01"
            required
            defaultValue={formatPriceInput(product.base_price_cents)}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`prod-status-${product.id}`}
            className="block text-xs font-medium text-ink"
          >
            Estado
          </label>
          <select
            id={`prod-status-${product.id}`}
            name="status"
            defaultValue={product.status}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="active">Activo</option>
            <option value="draft">Borrador</option>
            <option value="archived">Archivado</option>
          </select>
        </div>

        <div className="sm:col-span-2 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-ink">
            <input
              type="checkbox"
              name="isFeatured"
              defaultChecked={product.is_featured}
              className="size-4 accent-wine"
            />
            Destacado
          </label>

          <Button type="submit" size="sm" disabled={isUpdating} className="h-9 px-3">
            {isUpdating ? "..." : "Guardar"}
          </Button>
        </div>

        <div className="sm:col-span-12">
          <label
            htmlFor={`prod-desc-${product.id}`}
            className="block text-xs font-medium text-ink"
          >
            Descripción corta
          </label>
          <input
            id={`prod-desc-${product.id}`}
            name="shortDescription"
            type="text"
            defaultValue={product.short_description ?? ""}
            placeholder="Resumen breve para tarjetas y listado"
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </form>

      <div className="mt-3">
        <ActionFeedback
          state={updateState.error || updateState.success ? updateState : deleteState}
        />
      </div>

      <div className="mt-5 border-t border-border/70 pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-wine">
            Variantes / tonos e inventario ({product.variants.length})
          </h4>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAddVariant((prev) => !prev)}
          >
            <Plus className="size-3.5" />
            {showAddVariant ? "Cerrar" : "Agregar variante"}
          </Button>
        </div>

        {showAddVariant ? (
          <form
            action={createVariantFormAction}
            className="mb-4 rounded-md border border-wine/20 bg-blush/40 p-3 space-y-3"
          >
            <input type="hidden" name="productId" value={product.id} />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-ink">
                  Nombre de tono / variante *
                </label>
                <input
                  name="name"
                  type="text"
                  required
                  placeholder="Ej. 02 Rose Nude"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  SKU
                </label>
                <input
                  name="sku"
                  type="text"
                  placeholder="TRD-002"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  Color (#hex)
                </label>
                <input
                  name="shadeHex"
                  type="text"
                  placeholder="#C97B7D"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  Precio (opcional)
                </label>
                <input
                  name="price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder={formatPriceInput(product.base_price_cents)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-ink">
                  Stock inicial *
                </label>
                <input
                  name="stock"
                  type="number"
                  min={0}
                  step={1}
                  defaultValue={0}
                  required
                  className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <ActionFeedback state={variantState} />
              </div>
              <Button type="submit" size="sm" disabled={isCreatingVariant}>
                {isCreatingVariant ? "Agregando..." : "Guardar variante"}
              </Button>
            </div>
          </form>
        ) : null}

        <div className="space-y-2.5">
          {product.variants.map((variant) => (
            <VariantRowEditor
              key={variant.id}
              variant={variant}
              basePriceCents={product.base_price_cents}
            />
          ))}
        </div>
      </div>
    </article>
  );
}

export function ProductsManager({ categories, products }: ProductsManagerProps) {
  const [createState, createFormAction, isCreating] = useActionState(
    createProductAction,
    INITIAL_STATE
  );
  const [catState, catFormAction, isCreatingCat] = useActionState(
    createCategoryAction,
    INITIAL_STATE
  );
  const [csvState, csvFormAction, isImportingCsv] = useActionState(
    importProductsCsvAction,
    INITIAL_STATE
  );
  const [search, setSearch] = useState("");

  const handleDownloadCsvTemplate = () => {
    const csvSample = [
      "nombre,categoria,precio,estado,destacado,variante,sku,color_hex,stock,descripcion_corta",
      "Gloss Labial Berry Glow,Labios,49.90,active,si,01 Berry Rose,TRD-LAB-01,#B84A62,25,Acabado brillante hidratante",
      "Gloss Labial Berry Glow,Labios,49.90,active,si,02 Rose Nude,TRD-LAB-02,#D68C94,18,Acabado brillante hidratante",
      "Base Fluida Silk,Rostro,89.00,active,no,Tono Beige Medio,TRD-ROS-01,#D8B094,12,Cobertura media natural",
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvSample], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "trendy-plantilla-productos.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.category_name ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="nuevo-producto-heading"
          className="rounded-lg border border-border bg-white p-6 lg:col-span-8"
        >
          <h2
            id="nuevo-producto-heading"
            className="font-serif text-xl font-medium text-wine"
          >
            Nuevo producto
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Crea un producto y su variante inicial con stock real en Supabase.
          </p>

          <form action={createFormAction} className="mt-4 space-y-4">
            <ActionFeedback state={createState} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink">
                  Nombre del producto *
                </label>
                <input
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="Ej. Gloss Labial Berry Glow"
                  className="mt-1 h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Categoría
                </label>
                <select
                  name="categoryId"
                  defaultValue=""
                  className="mt-1 h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="">Sin categoría</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Precio base (S/) *
                </label>
                <input
                  name="price"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  placeholder="49.90"
                  className="mt-1 h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">
                  Estado inicial
                </label>
                <select
                  name="status"
                  defaultValue="active"
                  className="mt-1 h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="active">Activo (visible en tienda)</option>
                  <option value="draft">Borrador</option>
                  <option value="archived">Archivado</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink">
                Descripción corta
              </label>
              <input
                name="shortDescription"
                type="text"
                placeholder="Acabado brillante hidratante con ácido hialurónico"
                className="mt-1 h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
              />
            </div>

            <div className="rounded-md border border-border/80 bg-nude/40 p-3">
              <p className="mb-2 text-xs font-semibold text-wine">
                Variante e inventario inicial
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-medium text-ink">
                    Tono / variante
                  </label>
                  <input
                    name="variantName"
                    type="text"
                    defaultValue="Estándar"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-ink">
                    SKU
                  </label>
                  <input
                    name="sku"
                    type="text"
                    placeholder="TRD-001"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-ink">
                    Color (#hex)
                  </label>
                  <input
                    name="shadeHex"
                    type="text"
                    placeholder="#C97B7D"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-ink">
                    Stock inicial *
                  </label>
                  <input
                    name="stock"
                    type="number"
                    min={0}
                    step={1}
                    defaultValue={10}
                    required
                    className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  name="isFeatured"
                  className="size-4 accent-wine"
                />
                Marcar como producto destacado
              </label>

              <Button type="submit" size="lg" disabled={isCreating} className="h-10 px-5">
                {isCreating ? "Creando..." : "Crear producto"}
              </Button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="nueva-categoria-heading"
          className="rounded-lg border border-border bg-white p-6 lg:col-span-4"
        >
          <h2
            id="nueva-categoria-heading"
            className="font-serif text-xl font-medium text-wine"
          >
            Categorías ({categories.length})
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Agrega nuevas categorías para organizar tus productos.
          </p>

          <form action={catFormAction} className="mt-4 space-y-3">
            <ActionFeedback state={catState} />
            <div>
              <label className="block text-xs font-medium text-ink">
                Nombre *
              </label>
              <input
                name="name"
                type="text"
                required
                minLength={2}
                placeholder="Ej. Brochas"
                className="mt-1 h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">
                Descripción
              </label>
              <input
                name="description"
                type="text"
                placeholder="Descripción breve"
                className="mt-1 h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              />
            </div>
            <Button type="submit" size="sm" disabled={isCreatingCat} className="h-9 w-full">
              {isCreatingCat ? "Creando..." : "Agregar categoría"}
            </Button>
          </form>

          <ul className="mt-5 space-y-1.5 border-t border-border/70 pt-4 text-xs">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="flex items-center justify-between rounded bg-nude/50 px-2.5 py-1.5"
              >
                <span className="font-medium text-ink">{cat.name}</span>
                <span className="text-ink-muted">{cat.slug}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section
        aria-labelledby="importar-csv-heading"
        className="rounded-lg border border-border bg-white p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-blush text-wine">
              <FileSpreadsheet className="size-4" />
            </span>
            <div>
              <h2
                id="importar-csv-heading"
                className="font-serif text-xl font-medium text-wine"
              >
                Importar productos y stock desde archivo .csv
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Columnas admitidas: <code>nombre</code>, <code>categoria</code>,{" "}
                <code>precio</code>, <code>estado</code>, <code>destacado</code>,{" "}
                <code>variante</code>, <code>sku</code>, <code>color_hex</code>,{" "}
                <code>stock</code>, <code>descripcion_corta</code>. Acepta comas (
                <code>,</code>) o punto y coma (<code>;</code>) de Excel.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadCsvTemplate}
            className="shrink-0"
          >
            <Download className="size-3.5" />
            Descargar plantilla .csv
          </Button>
        </div>

        <form
          action={csvFormAction}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <input
            name="file"
            type="file"
            accept=".csv,text/csv"
            required
            aria-label="Seleccionar archivo CSV de productos"
            className="block w-full rounded-md border border-input bg-nude/30 px-3 py-2 text-sm text-ink file:mr-3 file:rounded file:border-0 file:bg-blush file:px-3 file:py-1 file:text-xs file:font-medium file:text-wine hover:file:bg-blush-deep"
          />

          <Button
            type="submit"
            size="lg"
            disabled={isImportingCsv}
            className="h-10 shrink-0 px-5"
          >
            <Upload className="size-4" />
            {isImportingCsv ? "Importando..." : "Importar CSV"}
          </Button>
        </form>

        <div className="mt-3">
          <ActionFeedback state={csvState} />
        </div>
      </section>

      <section aria-labelledby="lista-productos-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="lista-productos-heading"
              className="font-serif text-2xl font-medium text-wine"
            >
              Catálogo e inventario ({filteredProducts.length})
            </h2>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, slug o categoría..."
            aria-label="Buscar productos"
            className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm sm:w-72"
          />
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-white p-10 text-center text-sm text-ink-muted">
            No hay productos registrados todavía. Usa el formulario superior para
            crear el primero.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProducts.map((product) => (
              <ProductCardEditor
                key={product.id}
                product={product}
                categories={categories}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
