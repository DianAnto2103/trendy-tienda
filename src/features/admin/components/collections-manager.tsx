"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, FolderPlus, Plus, Search, Trash2, X } from "lucide-react";
import {
  bulkAssignCollectionAction,
  createCategoryAction,
  deleteCategoryAction,
  type AdminActionState,
} from "@/features/admin/actions";
import type { ProductWithVariants } from "@/features/admin/queries";
import { cn } from "@/lib/utils";
import type { CategoryRow } from "@/types/database";

interface CollectionsManagerProps {
  categories: CategoryRow[];
  products: ProductWithVariants[];
}

const INITIAL_STATE: AdminActionState = {};

export function CollectionsManager({
  categories,
  products,
}: CollectionsManagerProps) {
  const router = useRouter();
  const [selectedCatId, setSelectedCatId] = useState<string>(
    categories[0]?.id ?? ""
  );
  const [createState, createFormAction, isCreating] = useActionState(
    createCategoryAction,
    INITIAL_STATE
  );
  const [deleteState, deleteFormAction, isDeleting] = useActionState(
    deleteCategoryAction,
    INITIAL_STATE
  );

  const [addSearch, setAddSearch] = useState("");
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<AdminActionState>({});
  const [isAssigning, startAssignTransition] = useTransition();

  const selectedCategory =
    categories.find((c) => c.id === selectedCatId) ?? categories[0] ?? null;

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      if (p.category_id) {
        map.set(p.category_id, (map.get(p.category_id) ?? 0) + 1);
      }
    }
    return map;
  }, [products]);

  const productsInCollection = useMemo(() => {
    if (!selectedCategory) return [];
    return products.filter((p) => p.category_id === selectedCategory.id);
  }, [products, selectedCategory]);

  const productsOutsideCollection = useMemo(() => {
    if (!selectedCategory) return [];
    const q = addSearch.trim().toLowerCase();
    return products
      .filter((p) => p.category_id !== selectedCategory.id)
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.category_name ?? "").toLowerCase().includes(q)
        );
      })
      .slice(0, 30);
  }, [products, selectedCategory, addSearch]);

  const togglePick = (id: string) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssignSelected = () => {
    if (!selectedCategory || pickedIds.length === 0) return;
    startAssignTransition(async () => {
      const res = await bulkAssignCollectionAction(
        pickedIds,
        selectedCategory.id
      );
      setFeedback(res);
      if (res.success) {
        setPickedIds([]);
        router.refresh();
      }
    });
  };

  const handleRemoveFromCollection = (productId: string) => {
    startAssignTransition(async () => {
      const res = await bulkAssignCollectionAction([productId], null);
      setFeedback(res);
      if (res.success) {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1a1a1a]">
            Colecciones
          </h1>
          <p className="mt-0.5 text-xs text-[#616161]">
            Selecciona una colección y agrega productos; se actualizarán al
            instante en la tienda.
          </p>
        </div>
      </div>

      {feedback.error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
        >
          {feedback.error}
        </div>
      ) : null}
      {feedback.success ? (
        <div
          role="status"
          className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-2.5 text-xs text-[#166534]"
        >
          {feedback.success}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Lista de colecciones + Crear nueva */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#e3e3e3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#616161]">
              Tus colecciones ({categories.length})
            </h2>

            <div className="mt-3 space-y-1">
              {categories.map((cat) => {
                const count = countByCategory.get(cat.id) ?? 0;
                const active = selectedCategory?.id === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCatId(cat.id);
                      setPickedIds([]);
                      setFeedback({});
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                      active
                        ? "bg-[#1a1a1a] font-medium text-white"
                        : "text-[#303030] hover:bg-[#f3f3f3]"
                    )}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span
                      className={cn(
                        "ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#f0f0f0] text-[#616161]"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#e3e3e3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-2">
              <FolderPlus className="size-4 text-[#1a1a1a]" />
              <h2 className="text-sm font-semibold text-[#1a1a1a]">
                Crear colección
              </h2>
            </div>

            <form action={createFormAction} className="mt-3 space-y-2.5">
              <input
                name="name"
                type="text"
                required
                minLength={2}
                placeholder="Ej. Rubores, Best Sellers, Promo"
                className="h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm text-[#1a1a1a]"
              />
              <input
                name="description"
                type="text"
                placeholder="Descripción breve (opcional)"
                className="h-9 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm text-[#1a1a1a]"
              />
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1a1a1a] text-xs font-medium text-white hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="size-3.5" />
                {isCreating ? "Creando..." : "Crear colección"}
              </button>
              {createState.error ? (
                <p className="text-xs text-destructive">{createState.error}</p>
              ) : null}
              {createState.success ? (
                <p className="text-xs text-[#166534]">{createState.success}</p>
              ) : null}
            </form>
          </div>
        </div>

        {/* Columna derecha: Detalle de colección y asignación de productos */}
        <div className="space-y-5 lg:col-span-8">
          {selectedCategory ? (
            <>
              <div className="rounded-xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ebebeb] pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[#1a1a1a]">
                      {selectedCategory.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#616161]">
                      URL en tienda:{" "}
                      <code>/catalogo?categoria={selectedCategory.slug}</code> ·{" "}
                      {productsInCollection.length} productos
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/catalogo?categoria=${selectedCategory.slug}`}
                      target="_blank"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 text-xs font-medium text-[#303030] hover:bg-[#f5f5f5]"
                    >
                      <ExternalLink className="size-3.5" />
                      Ver en tienda
                    </Link>

                    <form action={deleteFormAction}>
                      <input
                        type="hidden"
                        name="categoryId"
                        value={selectedCategory.id}
                      />
                      <button
                        type="submit"
                        disabled={isDeleting}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/15 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        Eliminar
                      </button>
                    </form>
                  </div>
                </div>
                {deleteState.error ? (
                  <p className="mt-2 text-xs text-destructive">
                    {deleteState.error}
                  </p>
                ) : null}

                {/* Agregar productos a esta colección */}
                <div className="mt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#616161]">
                      Agregar productos a &ldquo;{selectedCategory.name}&rdquo;
                    </h3>
                    {pickedIds.length > 0 ? (
                      <button
                        type="button"
                        disabled={isAssigning}
                        onClick={handleAssignSelected}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1a1a1a] px-3 text-xs font-medium text-white hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                        {isAssigning
                          ? "Moviendo..."
                          : `Agregar ${pickedIds.length} a ${selectedCategory.name}`}
                      </button>
                    ) : null}
                  </div>

                  <div className="relative mt-2.5">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
                    <input
                      type="search"
                      value={addSearch}
                      onChange={(e) => setAddSearch(e.target.value)}
                      placeholder="Buscar cualquier producto para moverlo a esta colección..."
                      className="h-9 w-full rounded-lg border border-[#d4d4d4] bg-[#fafafa] pl-8 pr-3 text-xs text-[#1a1a1a] focus:border-[#1a1a1a] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="mt-2.5 max-h-56 divide-y divide-[#f0f0f0] overflow-y-auto rounded-lg border border-[#ebebeb]">
                    {productsOutsideCollection.length === 0 ? (
                      <p className="p-4 text-center text-xs text-[#737373]">
                        No hay más productos disponibles con esa búsqueda.
                      </p>
                    ) : (
                      productsOutsideCollection.map((product) => {
                        const checked = pickedIds.includes(product.id);
                        return (
                          <label
                            key={product.id}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[#fafafa] cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePick(product.id)}
                                className="size-3.5 accent-[#1a1a1a]"
                              />
                              <span className="truncate font-medium text-[#1a1a1a]">
                                {product.name}
                              </span>
                            </span>
                            <span className="shrink-0 text-[11px] text-[#737373]">
                              {product.category_name ?? "Sin colección"}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Productos actualmente en esta colección */}
              <div className="rounded-xl border border-[#e3e3e3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <h3 className="text-sm font-semibold text-[#1a1a1a]">
                  Productos en {selectedCategory.name} (
                  {productsInCollection.length})
                </h3>

                {productsInCollection.length === 0 ? (
                  <p className="mt-4 rounded-lg border border-dashed border-[#e3e3e3] bg-[#fafafa] p-6 text-center text-xs text-[#616161]">
                    Aún no hay productos en esta colección. Búscalos arriba y
                    agrégalos en un clic.
                  </p>
                ) : (
                  <ul className="mt-3 max-h-96 divide-y divide-[#f0f0f0] overflow-y-auto">
                    {productsInCollection.map((product) => (
                      <li
                        key={product.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <Link
                          href={`/admin/productos/${product.id}`}
                          className="truncate font-medium text-[#1a1a1a] hover:underline"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          disabled={isAssigning}
                          onClick={() => handleRemoveFromCollection(product.id)}
                          title="Quitar de esta colección"
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[#737373] hover:bg-[#f3f3f3] hover:text-destructive cursor-pointer"
                        >
                          <X className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[#e3e3e3] bg-white p-10 text-center text-sm text-[#616161]">
              Crea tu primera colección en el panel izquierdo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
