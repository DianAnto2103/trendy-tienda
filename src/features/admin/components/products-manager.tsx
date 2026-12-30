"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import {
  bulkAssignCollectionAction,
  bulkUpdateProductStatusAction,
  importProductsCsvAction,
  type AdminActionState,
} from "@/features/admin/actions";
import { exportProductCsv, MAX_CSV_BYTES, MAX_CSV_ROWS } from "@/features/admin/product-csv";
import { isLowStock, LOW_STOCK_LIMIT } from "@/features/admin/inventory";
import type { ProductWithVariants } from "@/features/admin/queries";
import { missingPhoto, productMedia } from "@/features/catalog/product-media";
import { cn } from "@/lib/utils";
import type { CategoryRow, ProductStatus } from "@/types/database";

interface ProductsManagerProps {
  categories: CategoryRow[];
  products: ProductWithVariants[];
}

const INITIAL_STATE: AdminActionState = {};
const PAGE_SIZE = 50;

const STATUS_BADGE: Record<
  ProductStatus,
  { label: string; className: string }
> = {
  active: {
    label: "Activo",
    className: "bg-[#d4f4dd] text-[#116329]",
  },
  draft: {
    label: "Borrador",
    className: "bg-[#e3e9f4] text-[#284b7a]",
  },
  archived: {
    label: "Archivado",
    className: "bg-[#ebebeb] text-[#525252]",
  },
};

function formatPen(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export function ProductsManager({
  categories,
  products,
}: ProductsManagerProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<"all" | ProductStatus>("all");
  const [missingOnly, setMissingOnly] = useState(false);
  const [collectionFilter, setCollectionFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCollectionId, setBulkCollectionId] = useState<string>("");
  const [bulkFeedback, setBulkFeedback] = useState<AdminActionState>({});
  const [isBulkPending, startBulkTransition] = useTransition();

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvState, csvFormAction, isImportingCsv] = useActionState(
    importProductsCsvAction,
    INITIAL_STATE
  );

  const thumbnails = useMemo(() => new Map(products.map((p) => [
    p.id, productMedia(p.slug, p.uploadedImages).imageUrl,
  ])), [products]);
  const missingCount = products.filter((p) => thumbnails.get(p.id) === missingPhoto).length;

  const metrics = useMemo(() => {
    let activeCount = 0;
    let totalStock = 0;
    let lowOrZeroCount = 0;

    for (const p of products) {
      if (p.status === "active") activeCount += 1;
      for (const variant of p.variants) {
        if (!variant.is_active) continue;
        totalStock += variant.stock_quantity;
        if (isLowStock(variant)) lowOrZeroCount++;
      }
    }

    return { activeCount, totalStock, lowOrZeroCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (missingOnly && thumbnails.get(p.id) !== missingPhoto) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (collectionFilter === "none" && p.category_id !== null) return false;
      if (
        collectionFilter !== "all" &&
        collectionFilter !== "none" &&
        p.category_id !== collectionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.category_name ?? "").toLowerCase().includes(q) ||
        p.variants.some((v) => (v.sku ?? "").toLowerCase().includes(q))
      );
    });
  }, [products, statusFilter, collectionFilter, search, missingOnly, thumbnails]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredProducts.slice(startIndex, startIndex + PAGE_SIZE);

  const allPageSelected =
    pageItems.length > 0 &&
    pageItems.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllOnPage = () => {
    if (allPageSelected) {
      const pageIdSet = new Set(pageItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIdSet.has(id)));
    } else {
      const next = new Set(selectedIds);
      pageItems.forEach((i) => next.add(i.id));
      setSelectedIds([...next]);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAssignCollection = () => {
    if (selectedIds.length === 0) return;
    startBulkTransition(async () => {
      const result = await bulkAssignCollectionAction(
        selectedIds,
        bulkCollectionId || null
      );
      setBulkFeedback(result);
      if (result.success) {
        setSelectedIds([]);
        router.refresh();
      }
    });
  };

  const handleBulkStatus = (status: ProductStatus) => {
    if (selectedIds.length === 0) return;
    startBulkTransition(async () => {
      const result = await bulkUpdateProductStatusAction(selectedIds, status);
      setBulkFeedback(result);
      if (result.success) {
        setSelectedIds([]);
        router.refresh();
      }
    });
  };

  const handleExportCsv = () => {
    const blob = new Blob([exportProductCsv(filteredProducts)], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "trendy-productos-export.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsvTemplate = () => {
    const csvSample = [
      "nombre,categoria,precio,estado,destacado,variante,sku,color_hex,stock,descripcion_corta",
      "Gloss Labial Berry Glow,Labios,49.90,active,si,01 Berry Rose,TRD-LAB-01,#B84A62,25,Acabado brillante hidratante",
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

  return (
    <div className="space-y-4">
      {/* Encabezado estilo Shopify */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-[#1a1a1a]">
          Productos
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 text-xs font-medium text-[#303030] shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#f5f5f5] cursor-pointer"
          >
            <Upload className="size-3.5" />
            Importar
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 text-xs font-medium text-[#303030] shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#f5f5f5] cursor-pointer"
          >
            <Download className="size-3.5" />
            Exportar
          </button>

          <Link
            href="/admin/productos/nuevo"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1a1a1a] px-3.5 text-xs font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors hover:bg-[#333333]"
          >
            <Plus className="size-3.5" />
            Producto
          </Link>
        </div>
      </div>

      {/* Barra de métricas estilo Shopify */}
      <div className="grid grid-cols-1 divide-y divide-[#ebebeb] rounded-xl border border-[#e3e3e3] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3.5">
          <p className="text-xs font-medium text-[#616161]">
            Productos activos
          </p>
          <p className="mt-1 text-lg font-semibold text-[#1a1a1a]">
            {metrics.activeCount}{" "}
            <span className="text-xs font-normal text-[#737373]">
              de {products.length} totales
            </span>
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs font-medium text-[#616161]">
            Unidades en inventario
          </p>
          <p className="mt-1 text-lg font-semibold text-[#1a1a1a]">
            {metrics.totalStock} en existencias
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs font-medium text-[#616161]">
            Variantes con stock bajo (≤ {LOW_STOCK_LIMIT})
          </p>
          <p className="mt-1 text-lg font-semibold text-[#b91c1c]">
            {metrics.lowOrZeroCount} variantes
          </p>
        </div>
      </div>

      {/* Feedback de acciones masivas */}
      {bulkFeedback.error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {bulkFeedback.error}
        </div>
      ) : null}
      {bulkFeedback.success ? (
        <div
          role="status"
          className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-xs text-[#166534]"
        >
          {bulkFeedback.success}
        </div>
      ) : null}

      {/* Contenedor principal de tabla estilo Shopify */}
      <div className="overflow-hidden rounded-xl border border-[#e3e3e3] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        {/* Filtros superiores */}
        <div className="flex flex-col gap-2.5 border-b border-[#ebebeb] p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "active", label: "Activos" },
                { id: "draft", label: "Borradores" },
                { id: "archived", label: "Archivados" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  statusFilter === tab.id
                    ? "bg-[#ebebeb] text-[#1a1a1a]"
                    : "text-[#616161] hover:bg-[#f5f5f5]"
                )}
              >
                {tab.label}
              </button>
            ))}

            <select
              aria-label="Filtrar por colección"
              value={collectionFilter}
              onChange={(e) => {
                setCollectionFilter(e.target.value);
                setPage(1);
              }}
              className="ml-1 h-8 rounded-lg border border-[#e3e3e3] bg-white px-2.5 text-xs text-[#303030] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/15"
            >
              <option value="all">Todas las colecciones</option>
              <option value="none">Sin colección</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <button
              type="button" aria-pressed={missingOnly}
              onClick={() => { setMissingOnly(!missingOnly); setPage(1); }}
              className="ml-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-[#616161] hover:bg-blush aria-pressed:border-wine aria-pressed:bg-blush aria-pressed:text-wine"
            >
              Sin foto ({missingCount})
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]"
              strokeWidth={1.8}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar y filtrar productos..."
              aria-label="Buscar productos"
              className="h-8 w-full rounded-lg border border-[#e3e3e3] bg-[#fafafa] pl-8 pr-3 text-xs text-[#1a1a1a] placeholder:text-[#737373] focus:border-[#1a1a1a] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Barra de acción masiva cuando hay filas seleccionadas */}
        {selectedIds.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebebeb] bg-[#f7f7f7] px-4 py-2.5 text-xs">
            <span className="font-semibold text-[#1a1a1a]">
              {selectedIds.length}{" "}
              {selectedIds.length === 1 ? "seleccionado" : "seleccionados"}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Elegir colección para asignar"
                  value={bulkCollectionId}
                  onChange={(e) => setBulkCollectionId(e.target.value)}
                  className="h-7 rounded-md border border-[#d4d4d4] bg-white px-2 text-xs text-[#1a1a1a]"
                >
                  <option value="">Sin colección</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      Mover a: {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isBulkPending}
                  onClick={handleBulkAssignCollection}
                  className="h-7 rounded-md bg-[#1a1a1a] px-2.5 text-xs font-medium text-white hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
                >
                  {isBulkPending ? "Aplicando..." : "Aplicar colección"}
                </button>
              </div>

              <button
                type="button"
                disabled={isBulkPending}
                onClick={() => handleBulkStatus("active")}
                className="h-7 rounded-md border border-[#d4d4d4] bg-white px-2.5 text-xs font-medium text-[#303030] hover:bg-[#f0f0f0] cursor-pointer"
              >
                Activar
              </button>
              <button
                type="button"
                disabled={isBulkPending}
                onClick={() => handleBulkStatus("draft")}
                className="h-7 rounded-md border border-[#d4d4d4] bg-white px-2.5 text-xs font-medium text-[#303030] hover:bg-[#f0f0f0] cursor-pointer"
              >
                Pasar a borrador
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs text-[#616161] hover:underline cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          </div>
        ) : null}

        {/* Tabla */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#ebebeb] bg-[#f7f7f7] text-[12px] font-medium text-[#616161]">
              <tr>
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllOnPage}
                    aria-label="Seleccionar todos en esta página"
                    className="size-3.5 rounded accent-[#1a1a1a] cursor-pointer"
                  />
                </th>
                <th className="px-3 py-2.5">Producto</th>
                <th className="px-3 py-2.5">Estado</th>
                <th className="px-3 py-2.5">Inventario</th>
                <th className="px-3 py-2.5">Colección</th>
                <th className="px-3 py-2.5">Precio</th>
                <th className="w-12 px-3 py-2.5 text-right">Ver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-sm text-[#616161]"
                  >
                    No se encontraron productos con los filtros actuales.
                  </td>
                </tr>
              ) : (
                pageItems.map((product) => {
                  const isChecked = selectedIds.includes(product.id);
                  const totalStock = product.variants.reduce(
                    (sum, v) => sum + (v.is_active ? v.stock_quantity : 0),
                    0
                  );
                  const variantCount = product.variants.length;
                  const badge = STATUS_BADGE[product.status];
                  const thumbUrl = thumbnails.get(product.id) ?? missingPhoto;

                  return (
                    <tr
                      key={product.id}
                      className={cn(
                        "transition-colors hover:bg-[#fafafa]",
                        isChecked && "bg-[#f5f5f5]"
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(product.id)}
                          aria-label={`Seleccionar ${product.name}`}
                          className="size-3.5 rounded accent-[#1a1a1a] cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/admin/productos/${product.id}`}
                            className="relative size-10 shrink-0 overflow-hidden rounded-md border border-[#e5e5e5] bg-[#f7f7f7]"
                          >
                            <Image
                              src={thumbUrl}
                              alt={product.name}
                              fill
                              unoptimized={thumbUrl.startsWith("http")}
                              sizes="40px"
                              className="object-cover"
                            />
                          </Link>
                          <Link
                            href={`/admin/productos/${product.id}`}
                            className="font-medium text-[#1a1a1a] hover:underline"
                          >
                            {product.name}
                          </Link>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={cn(
                            product.variants.some(isLowStock)
                              ? "font-medium text-[#b91c1c]"
                              : "text-[#303030]"
                          )}
                        >
                          {totalStock} en existencias
                        </span>
                        {variantCount > 1 ? (
                          <span className="text-[#616161]">
                            {" "}
                            para {variantCount} variantes
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-[#4a4a4a]">
                        {product.category_name ?? (
                          <span className="text-[#999999]">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[#1a1a1a]">
                        {formatPen(product.base_price_cents)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {product.status === "active" ? (
                          <Link
                            href={`/producto/${product.slug}`}
                            target="_blank"
                            title="Ver en tienda"
                            aria-label={`Ver ${product.name} en la tienda`}
                            className="inline-flex size-8 items-center justify-center rounded-md text-[#616161] hover:bg-[#ebebeb] hover:text-[#1a1a1a]"
                          >
                            <Eye className="size-4" />
                          </Link>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación estilo Shopify (1-50) */}
        {filteredProducts.length > 0 ? (
          <div className="flex items-center justify-between border-t border-[#ebebeb] bg-[#fafafa] px-4 py-2.5 text-xs text-[#616161]">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[#e3e3e3] bg-white px-2 py-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Página anterior"
                className="inline-flex size-6 items-center justify-center rounded hover:bg-[#f3f3f3] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="px-1.5 font-medium text-[#1a1a1a]">
                {startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, filteredProducts.length)}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Página siguiente"
                className="inline-flex size-6 items-center justify-center rounded hover:bg-[#f3f3f3] disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
            <span>
              Mostrando {filteredProducts.length} productos · Página {safePage}{" "}
              de {totalPages}
            </span>
          </div>
        ) : null}
      </div>

      {/* Modal Importar CSV */}
      {importModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Importar productos desde CSV"
        >
          <button
            type="button"
            aria-label="Cerrar modal"
            onClick={() => setImportModalOpen(false)}
            className="fixed inset-0 bg-black/40 cursor-pointer"
          />

          <div className="relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#e3e3e3] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-[#1a1a1a]" />
                <h2 className="text-base font-semibold text-[#1a1a1a]">
                  Importar productos desde CSV
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                aria-label="Cerrar"
                className="inline-flex size-8 items-center justify-center rounded-md text-[#616161] hover:bg-[#f3f3f3] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#616161]">
              Sube un CSV en UTF-8 de hasta {MAX_CSV_ROWS} filas y {MAX_CSV_BYTES / 1024} KB.
              Si lo divides, conserva juntas las variantes de cada producto y repite
              el encabezado. Para actualizar productos, conserva sus identificadores.
              Las celdas opcionales vacías mantienen el valor existente.
            </p>

            <form action={csvFormAction} className="mt-4 space-y-4">
              <input
                name="file"
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  const input = event.currentTarget;
                  const size = input.files?.[0]?.size ?? 0;
                  input.setCustomValidity(size > MAX_CSV_BYTES ? "El archivo supera los 950 KB." : "");
                  input.reportValidity();
                }}
                required
                className="block w-full rounded-lg border border-dashed border-[#c9c9c9] bg-[#fafafa] p-4 text-xs text-[#303030] file:mr-3 file:rounded-md file:border-0 file:bg-[#1a1a1a] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white cursor-pointer"
              />

              {csvState.error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {csvState.error}
                </p>
              ) : null}
              {csvState.success ? (
                <p
                  role="status"
                  className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-xs text-[#166534]"
                >
                  {csvState.success}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ebebeb] pt-4">
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="inline-flex h-8 items-center gap-1.5 text-xs font-medium text-wine hover:underline cursor-pointer"
                >
                  <Download className="size-3.5" />
                  Descargar plantilla .csv
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(false)}
                    className="h-8 rounded-lg border border-[#d4d4d4] bg-white px-3 text-xs font-medium text-[#303030] hover:bg-[#f5f5f5] cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={isImportingCsv}
                    className="h-8 rounded-lg bg-[#1a1a1a] px-4 text-xs font-medium text-white hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
                  >
                    {isImportingCsv ? "Importando..." : "Importar CSV"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
