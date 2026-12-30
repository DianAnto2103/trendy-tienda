"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createProductAction,
  createVariantAction,
  deleteProductAction,
  deleteVariantAction,
  updateProductAction,
  updateVariantStockAction,
  type AdminActionState,
} from "@/features/admin/actions";
import type { ProductWithVariants } from "@/features/admin/queries";
import { ProductImagesUploader } from "@/features/admin/components/product-images-uploader";
import { ProductAttributesFields } from "@/features/admin/components/product-attributes-fields";
import { hasAttributes } from "@/features/catalog/attributes";
import { productMedia } from "@/features/catalog/product-media";
import { resolveProductImage } from "@/features/catalog/utils";
import { cn } from "@/lib/utils";
import type {
  CategoryRow,
  ProductStatus,
  ProductVariantRow,
} from "@/types/database";

interface ProductEditorFormProps {
  mode: "create" | "edit";
  categories: CategoryRow[];
  product?: ProductWithVariants;
}

const INITIAL_STATE: AdminActionState = {};

function formatPriceInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2);
}

function VariantInlineRow({
  variant,
  basePriceCents,
}: {
  variant: ProductVariantRow;
  basePriceCents: number;
}) {
  const [updState, updAction, isUpdating] = useActionState(
    updateVariantStockAction,
    INITIAL_STATE
  );
  const [delState, delAction, isDeleting] = useActionState(
    deleteVariantAction,
    INITIAL_STATE
  );

  return (
    <div className="rounded-lg border border-[#e5e5e5] bg-[#fafafa] p-3">
      <form
        action={updAction}
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end"
      >
        <input type="hidden" name="variantId" value={variant.id} />

        <div className="sm:col-span-4">
          <div className="flex items-center gap-2">
            {variant.shade_hex ? (
              <span
                className="inline-block size-3.5 shrink-0 rounded-full border border-[#d4d4d4]"
                style={{ backgroundColor: variant.shade_hex }}
              />
            ) : null}
            <span className="text-sm font-medium text-[#1a1a1a]">
              {variant.name}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#616161]">
            {variant.sku ? `SKU: ${variant.sku}` : "Sin SKU"}
          </p>
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[11px] font-medium text-[#616161]">
            Disponible (Stock)
          </label>
          <input
            name="stock"
            type="number"
            min={0}
            step={1}
            defaultValue={variant.stock_quantity}
            required
            className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm text-[#1a1a1a]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-[#616161]">
            Precio (S/)
          </label>
          <input
            name="price"
            type="number"
            min={0}
            step="0.01"
            defaultValue={formatPriceInput(variant.price_cents)}
            placeholder={formatPriceInput(basePriceCents)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm text-[#1a1a1a]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-[#616161]">
            Estado
          </label>
          <select
            name="isActive"
            defaultValue={variant.is_active ? "true" : "false"}
            className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2 text-xs text-[#1a1a1a]"
          >
            <option value="true">Activa</option>
            <option value="false">Oculta</option>
          </select>
        </div>

        <div className="sm:col-span-1 flex justify-end">
          <button
            type="submit"
            disabled={isUpdating}
            className="h-9 rounded-lg bg-[#1a1a1a] px-3 text-xs font-medium text-white hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
          >
            {isUpdating ? "..." : "OK"}
          </button>
        </div>
      </form>

      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="text-xs">
          {updState.error || delState.error ? (
            <span className="text-destructive">
              {updState.error || delState.error}
            </span>
          ) : null}
          {updState.success ? (
            <span className="text-[#166534]">{updState.success}</span>
          ) : null}
        </div>
        <form
          action={delAction}
          onSubmit={(event) => {
            if (!window.confirm(`¿Eliminar la variante «${variant.name}»? Esta acción es irreversible.`)) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="variantId" value={variant.id} />
          <button
            type="submit"
            disabled={isDeleting}
            className="inline-flex items-center gap-1 text-[11px] text-destructive hover:underline cursor-pointer"
          >
            <Trash2 className="size-3" />
            Quitar
          </button>
        </form>
      </div>
    </div>
  );
}

export function ProductEditorForm({
  mode,
  categories,
  product,
}: ProductEditorFormProps) {
  const isEdit = mode === "edit" && Boolean(product);

  const [formState, formAction, isSaving] = useActionState(
    isEdit ? updateProductAction : createProductAction,
    INITIAL_STATE
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteProductAction,
    INITIAL_STATE
  );
  const [variantState, createVariantFormAction, isCreatingVariant] =
    useActionState(createVariantAction, INITIAL_STATE);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    product?.category_id ?? ""
  );
  const [status, setStatus] = useState<ProductStatus>(
    product?.status ?? "active"
  );
  const [showComparePrice, setShowComparePrice] = useState(
    Boolean(product?.compare_at_price_cents)
  );
  const [showOptionsCreate, setShowOptionsCreate] = useState(false);
  const [showAddVariantEdit, setShowAddVariantEdit] = useState(false);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const previewImageUrl = product
    ? productMedia(product.slug, product.uploadedImages).imageUrl
    : resolveProductImage(selectedCategory?.slug);

  return (
    <div className="mx-auto max-w-[1040px] space-y-5">
      {/* Barra superior minimalista estilo Captura 2 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/productos"
            aria-label="Volver a Productos"
            className="inline-flex size-8 items-center justify-center rounded-full border border-[#d4d4d4] bg-white text-[#303030] shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#f5f5f5]"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="flex items-center gap-1.5 text-sm">
            <Link
              href="/admin/productos"
              className="text-[#616161] hover:text-[#1a1a1a]"
            >
              Productos
            </Link>
            <span className="text-[#a3a3a3]">/</span>
            <span className="font-semibold text-[#1a1a1a]">
              {isEdit && product ? product.name : "Agregar producto"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isEdit && product?.status === "active" ? (
            <Link
              href={`/producto/${product.slug}`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 text-xs font-medium text-[#303030] hover:bg-[#f5f5f5]"
            >
              <ExternalLink className="size-3.5" />
              Ver en tienda
            </Link>
          ) : null}

          <button
            type="submit"
            form="shopify-product-form"
            disabled={isSaving}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1a1a1a] px-4 text-xs font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>

      {/* Mensajes de estado */}
      {formState.error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          {formState.error}
        </div>
      ) : null}
      {formState.success ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-xs text-[#166534]"
        >
          <span>{formState.success}</span>
          <div className="flex items-center gap-3">
            {selectedCategory ? (
              <Link
                href={`/catalogo?categoria=${selectedCategory.slug}`}
                target="_blank"
                className="font-semibold underline"
              >
                Ver en colección {selectedCategory.name} →
              </Link>
            ) : null}
            <Link href="/admin/productos" className="font-medium underline">
              Volver al listado
            </Link>
          </div>
        </div>
      ) : null}

      {/* Cargador real de imágenes a Supabase Storage (solo en modo edición, fuera del form principal) */}
      {isEdit && product ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {product.status === "active" && (
              <Link href={`/producto/${encodeURIComponent(product.slug)}`} target="_blank"
                className="mb-3 inline-flex items-center text-sm font-medium text-wine underline underline-offset-4">
                Ver esta referencia en la tienda
              </Link>
            )}
            <ProductImagesUploader
              productId={product.id}
              productName={product.name}
              images={product.uploadedImages}
              fallbackImageUrl={previewImageUrl}
            />
          </div>
        </div>
      ) : null}

      {/* Layout principal de 2 columnas estilo Captura 2 */}
      <form
        id="shopify-product-form"
        action={formAction}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {isEdit && product ? (
          <input type="hidden" name="productId" value={product.id} />
        ) : null}
        <input type="hidden" name="categoryId" value={selectedCategoryId} />
        <input type="hidden" name="status" value={status} />

        {/* COLUMNA IZQUIERDA (Principal) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Tarjeta Multimedia en modo creación */}
          {!isEdit ? (
            <div className="rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d4d4d4] bg-[#fafafa] px-4 py-6 text-center">
                <div className="relative size-20 overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-xs">
                  <Image
                    src={previewImageUrl}
                    alt="Vista previa multimedia"
                    fill
                    unoptimized={previewImageUrl.startsWith("http")}
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#303030]">
                  <ImagePlus className="size-3.5 text-[#616161]" />
                  Primero publica el producto para subir sus fotos propias
                </p>
                <p className="mt-0.5 text-[11px] text-[#737373]">
                  Mientras tanto, usa automáticamente la portada de{" "}
                  <strong>{selectedCategory?.name ?? "General"}</strong>.
                </p>
              </div>
            </div>
          ) : null}

          {/* Nombre grande + Descripción estilo Captura 2 */}
          <div className="space-y-4 rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div>
              <label htmlFor="prod-name-main" className="sr-only">
                Nombre del producto
              </label>
              <input
                id="prod-name-main"
                name="name"
                type="text"
                required
                minLength={2}
                defaultValue={product?.name ?? ""}
                placeholder="Agrega el nombre del producto"
                className="w-full rounded-xl border border-[#d4d4d4] bg-white px-4 py-3 text-lg font-medium text-[#1a1a1a] placeholder:text-[#8a8a8a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-[#d4d4d4] bg-white focus-within:border-[#2563eb] focus-within:ring-2 focus-within:ring-[#2563eb]/20">
              <div className="flex items-center justify-between border-b border-[#ebebeb] bg-[#fafafa] px-3.5 py-2 text-[11px] font-medium text-[#616161]">
                <span>Descripción del producto</span>
                <span>Resumen + detalles</span>
              </div>
              <input
                name="shortDescription"
                type="text"
                defaultValue={product?.short_description ?? ""}
                placeholder="Resumen corto (se muestra en las tarjetas del catálogo)"
                className="w-full border-b border-[#f0f0f0] bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8a8a8a] focus:outline-none"
              />
              <textarea
                name="description"
                rows={4}
                defaultValue={product?.description ?? ""}
                placeholder="Agrega una descripción detallada del producto, acabado, ingredientes o modo de uso..."
                className="w-full resize-y bg-white px-3.5 py-3 text-sm text-[#1a1a1a] placeholder:text-[#8a8a8a] focus:outline-none"
              />
            </div>
          </div>

          {/* Tarjeta Precio estilo Captura 2 */}
          <div className="rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <h2 className="text-sm font-semibold text-[#1a1a1a]">Precio</h2>

            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prod-price-main"
                  className="block text-xs font-medium text-[#616161]"
                >
                  Precio de venta
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#616161]">
                    S/
                  </span>
                  <input
                    id="prod-price-main"
                    name="price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    defaultValue={formatPriceInput(product?.base_price_cents)}
                    placeholder="0.00"
                    className="h-10 w-full rounded-xl border border-[#d4d4d4] bg-white pl-9 pr-3 text-sm text-[#1a1a1a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
                  />
                </div>
              </div>

              {showComparePrice ? (
                <div>
                  <label
                    htmlFor="prod-compare-price"
                    className="block text-xs font-medium text-[#616161]"
                  >
                    Precio de comparación (tachado)
                  </label>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#616161]">
                      S/
                    </span>
                    <input
                      id="prod-compare-price"
                      name="compareAtPrice"
                      type="number"
                      min={0}
                      step="0.01"
                      defaultValue={formatPriceInput(
                        product?.compare_at_price_cents
                      )}
                      placeholder="0.00"
                      className="h-10 w-full rounded-xl border border-[#d4d4d4] bg-white pl-9 pr-3 text-sm text-[#1a1a1a] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {!showComparePrice ? (
              <button
                type="button"
                onClick={() => setShowComparePrice(true)}
                className="mt-3 inline-flex items-center gap-1 rounded-full border border-dashed border-[#c9c9c9] px-3 py-1 text-xs font-medium text-[#4a4a4a] hover:bg-[#f5f5f5] cursor-pointer"
              >
                <Plus className="size-3" />
                Precio de comparación
              </button>
            ) : null}
          </div>

          {/* Características de maquillaje: se envían junto con el resto del formulario */}
          <input
            type="hidden"
            name="hadAttributes"
            value={hasAttributes(product?.attributes) ? "1" : "0"}
          />
          <ProductAttributesFields defaults={product?.attributes} />

          {/* Tarjeta Inventario y Opciones (cuando es NUEVO producto) */}
          {!isEdit ? (
            <div className="space-y-4 rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1a1a1a]">
                  Inventario y opciones
                </h2>
                <button
                  type="button"
                  onClick={() => setShowOptionsCreate((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-wine hover:underline cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  {showOptionsCreate
                    ? "Ocultar tono y color"
                    : "Agrega opciones como tono y color"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prod-stock-init"
                    className="block text-xs font-medium text-[#616161]"
                  >
                    Disponible (unidades en stock)
                  </label>
                  <input
                    id="prod-stock-init"
                    name="stock"
                    type="number"
                    min={0}
                    step={1}
                    defaultValue={1}
                    required
                    className="mt-1 h-10 w-full rounded-xl border border-[#d4d4d4] bg-white px-3 text-sm text-[#1a1a1a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-sku-init"
                    className="block text-xs font-medium text-[#616161]"
                  >
                    SKU (opcional)
                  </label>
                  <input
                    id="prod-sku-init"
                    name="sku"
                    type="text"
                    placeholder="Ej. TRD-001"
                    className="mt-1 h-10 w-full rounded-xl border border-[#d4d4d4] bg-white px-3 text-sm text-[#1a1a1a]"
                  />
                </div>
              </div>

              {showOptionsCreate ? (
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#ebebeb] bg-[#fafafa] p-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prod-variant-init"
                      className="block text-xs font-medium text-[#616161]"
                    >
                      Nombre del tono / variante
                    </label>
                    <input
                      id="prod-variant-init"
                      name="variantName"
                      type="text"
                      defaultValue="Estándar"
                      placeholder="Ej. 01 Rose Nude"
                      className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prod-hex-init"
                      className="block text-xs font-medium text-[#616161]"
                    >
                      Color del swatch (#RRGGBB)
                    </label>
                    <input
                      id="prod-hex-init"
                      name="shadeHex"
                      type="text"
                      placeholder="#C97B7D"
                      className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <input type="hidden" name="variantName" value="Estándar" />
              )}
            </div>
          ) : null}
        </div>

        {/* COLUMNA DERECHA (Panel lateral estilo Captura 2) */}
        <div className="space-y-4 lg:col-span-4">
          {/* Estado */}
          <div className="rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1a1a1a]">
                Estado
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#303030]">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    status === "active"
                      ? "bg-[#22c55e]"
                      : status === "draft"
                        ? "bg-[#3b82f6]"
                        : "bg-[#9ca3af]"
                  )}
                />
                {status === "active"
                  ? "Activo"
                  : status === "draft"
                    ? "Borrador"
                    : "Archivado"}
              </span>
            </div>

            <select
              aria-label="Estado del producto"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="mt-3 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm text-[#1a1a1a]"
            >
              <option value="active">Activo (visible en tienda)</option>
              <option value="draft">Borrador (oculto)</option>
              <option value="archived">Archivado</option>
            </select>

            <label className="mt-4 flex items-center justify-between gap-2 border-t border-[#f0f0f0] pt-3.5 text-xs text-[#303030] cursor-pointer">
              <span>Destacar en la página principal</span>
              <input
                type="checkbox"
                name="isFeatured"
                defaultChecked={product?.is_featured ?? false}
                className="size-4 accent-[#1a1a1a]"
              />
            </label>
          </div>

          {/* Colecciones (con actualización instantánea hacia la tienda) */}
          <div className="rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#1a1a1a]">
                Colecciones
              </h2>
              <Link
                href="/admin/colecciones"
                className="text-[11px] font-medium text-wine hover:underline"
              >
                Gestionar +
              </Link>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#616161]">
              Selecciona la colección donde aparecerá este producto en la tienda.
            </p>

            <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("")}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                  selectedCategoryId === ""
                    ? "border-[#1a1a1a] bg-[#f5f5f5] font-semibold text-[#1a1a1a]"
                    : "border-[#ebebeb] bg-white text-[#4a4a4a] hover:bg-[#fafafa]"
                )}
              >
                <span>Sin colección</span>
                {selectedCategoryId === "" ? (
                  <Check className="size-3.5 text-[#1a1a1a]" />
                ) : null}
              </button>

              {categories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                      active
                        ? "border-[#1a1a1a] bg-[#f5f5f5] font-semibold text-[#1a1a1a]"
                        : "border-[#ebebeb] bg-white text-[#4a4a4a] hover:bg-[#fafafa]"
                    )}
                  >
                    <span>{cat.name}</span>
                    {active ? <Check className="size-3.5 text-[#1a1a1a]" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="h-10 w-full rounded-xl bg-[#1a1a1a] text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
          >
            {isSaving
              ? "Guardando..."
              : isEdit
                ? "Guardar cambios"
                : "Publicar producto"}
          </button>
        </div>
      </form>

      {/* Sección de Variantes / Inventario y Eliminar (solo en modo edición, fuera del form principal) */}
      {isEdit && product ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-8">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1a1a1a]">
                Variantes e inventario ({product.variants.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowAddVariantEdit((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4d4d4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#303030] hover:bg-[#f5f5f5] cursor-pointer"
              >
                <Plus className="size-3.5" />
                {showAddVariantEdit ? "Cerrar" : "Agregar tono / variante"}
              </button>
            </div>

            {showAddVariantEdit ? (
              <form
                action={createVariantFormAction}
                className="space-y-3 rounded-xl border border-[#d4d4d4] bg-[#fafafa] p-4"
              >
                <input type="hidden" name="productId" value={product.id} />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[#616161]">
                      Nombre de tono *
                    </label>
                    <input
                      name="name"
                      type="text"
                      required
                      placeholder="Ej. 02 Rose Nude"
                      className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#616161]">
                      SKU
                    </label>
                    <input
                      name="sku"
                      type="text"
                      placeholder="TRD-002"
                      className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#616161]">
                      Color #hex
                    </label>
                    <input
                      name="shadeHex"
                      type="text"
                      placeholder="#C97B7D"
                      className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#616161]">
                      Stock *
                    </label>
                    <input
                      name="stock"
                      type="number"
                      min={0}
                      defaultValue={0}
                      required
                      className="mt-1 h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-2.5 text-sm"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-destructive">
                    {variantState.error}
                  </span>
                  <button
                    type="submit"
                    disabled={isCreatingVariant}
                    className="h-8 rounded-lg bg-[#1a1a1a] px-3.5 text-xs font-medium text-white hover:bg-[#333333] cursor-pointer"
                  >
                    {isCreatingVariant ? "Agregando..." : "Guardar variante"}
                  </button>
                </div>
              </form>
            ) : null}

            <div className="space-y-2.5">
              {product.variants.map((variant) => (
                <VariantInlineRow
                  key={variant.id}
                  variant={variant}
                  basePriceCents={product.base_price_cents}
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-destructive/25 bg-white p-5">
              <h3 className="text-xs font-semibold text-destructive">
                Eliminar producto
              </h3>
              <p className="mt-1 text-[11px] text-[#616161]">
                Esta acción eliminará el producto y sus variantes de la tienda.
              </p>
              <form
                action={deleteAction}
                onSubmit={(event) => {
                  if (!window.confirm(`¿Eliminar «${product.name}» y todas sus variantes? Esta acción es irreversible.`)) {
                    event.preventDefault();
                  }
                }}
                className="mt-3"
              >
                <input type="hidden" name="productId" value={product.id} />
                <button
                  type="submit"
                  disabled={isDeleting}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 text-xs font-medium text-destructive hover:bg-destructive/15 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  {isDeleting ? "Eliminando..." : "Eliminar producto"}
                </button>
              </form>
              {deleteState.error ? (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {deleteState.error}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
