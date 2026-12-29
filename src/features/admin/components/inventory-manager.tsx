"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import {
  updateVariantStockAction,
  type AdminActionState,
} from "@/features/admin/actions";
import type { ProductWithVariants } from "@/features/admin/queries";
import { isLowStock, LOW_STOCK_LIMIT } from "@/features/admin/inventory";
import { cn } from "@/lib/utils";
import type { ProductVariantRow } from "@/types/database";

interface InventoryManagerProps {
  products: ProductWithVariants[];
}

interface FlatInventoryRow {
  productId: string;
  productName: string;
  categoryName: string | null;
  variant: ProductVariantRow;
}

const INITIAL_STATE: AdminActionState = {};
const PAGE_SIZE = 100;

function InventoryRowEditor({ row }: { row: FlatInventoryRow }) {
  const [state, action, isPending] = useActionState(
    updateVariantStockAction,
    INITIAL_STATE
  );

  return (
    <tr className="hover:bg-[#fafafa]">
      <td className="px-4 py-2.5">
        <Link
          href={`/admin/productos/${row.productId}`}
          className="font-medium text-[#1a1a1a] hover:underline"
        >
          {row.productName}
        </Link>
        <p className="text-[11px] text-[#737373]">
          {row.variant.name}
          {row.categoryName ? ` · ${row.categoryName}` : ""}
          {!row.variant.is_active ? " · Oculta" : ""}
        </p>
      </td>
      <td className="px-3 py-2.5 text-xs text-[#616161]">
        {row.variant.sku ?? "—"}
      </td>
      <td className="px-3 py-2.5">
        <form action={action} className="flex items-center gap-2">
          <input type="hidden" name="variantId" value={row.variant.id} />
          <input
            name="stock"
            required
            type="number"
            min={0}
            step={1}
            defaultValue={row.variant.stock_quantity}
            aria-label={`Stock de ${row.productName}, ${row.variant.name}`}
            className={cn(
              "h-8 w-20 rounded-lg border bg-white px-2.5 text-xs font-medium",
              isLowStock(row.variant)
                ? "border-destructive/40 text-[#b91c1c]"
                : "border-[#d4d4d4] text-[#1a1a1a]"
            )}
          />
          <button
            type="submit"
            disabled={isPending}
            className="h-8 rounded-lg bg-[#1a1a1a] px-3 text-xs font-medium text-white hover:bg-[#333333] disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "..." : "Guardar"}
          </button>
          {state.success ? (
            <span className="text-[11px] text-[#166534]">Guardado</span>
          ) : null}
          {state.error ? (
            <span className="text-[11px] text-destructive">{state.error}</span>
          ) : null}
        </form>
      </td>
    </tr>
  );
}

export function InventoryManager({ products }: InventoryManagerProps) {
  const stock = useSearchParams().get("stock");
  const filter = stock === "low" || stock === "zero" ? stock : "all";
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");

  const flatRows = useMemo<FlatInventoryRow[]>(() => {
    const rows: FlatInventoryRow[] = [];
    for (const p of products) {
      for (const v of p.variants) {
        rows.push({
          productId: p.id,
          productName: p.name,
          categoryName: p.category_name,
          variant: v,
        });
      }
    }
    return rows;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flatRows.filter((row) => {
      if (filter === "zero" && (!row.variant.is_active || row.variant.stock_quantity !== 0)) return false;
      if (filter === "low" && !isLowStock(row.variant)) return false;
      if (!q) return true;
      return (
        row.productName.toLowerCase().includes(q) ||
        row.variant.name.toLowerCase().includes(q) ||
        (row.variant.sku ?? "").toLowerCase().includes(q)
      );
    });
  }, [flatRows, filter, search]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1a1a1a]">
          Inventario
        </h1>
        <p className="mt-0.5 text-xs text-[#616161]">
          Ajusta rápidamente las unidades disponibles de cualquier producto o tono.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#e3e3e3] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex flex-col gap-2.5 border-b border-[#ebebeb] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: "all", label: `Todos (${flatRows.length})` },
                { id: "low", label: `Stock bajo (≤ ${LOW_STOCK_LIMIT})` },
                { id: "zero", label: "Agotados (0)" },
              ] as const
            ).map((tab) => (
              <Link
                key={tab.id}
                href={tab.id === "all" ? "/admin/inventario" : `/admin/inventario?stock=${tab.id}`}
                scroll={false}
                aria-current={filter === tab.id ? "page" : undefined}
                onClick={() => setVisibleCount(PAGE_SIZE)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  filter === tab.id
                    ? "bg-[#ebebeb] text-[#1a1a1a]"
                    : "text-[#616161] hover:bg-[#f5f5f5]"
                )}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Buscar producto, tono o SKU"
              placeholder="Buscar producto, tono o SKU..."
              className="h-8 w-full rounded-lg border border-[#e3e3e3] bg-[#fafafa] pl-8 pr-3 text-xs text-[#1a1a1a] focus:border-[#1a1a1a] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#ebebeb] bg-[#f7f7f7] text-[12px] font-medium text-[#616161]">
              <tr>
                <th className="px-4 py-2.5">Producto / Variante</th>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Disponible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {filtered.slice(0, visibleCount).map((row) => (
                <InventoryRowEditor key={row.variant.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border p-3 text-xs text-ink-muted">
          <span role="status">
            {filtered.length
              ? `Mostrando ${Math.min(visibleCount, filtered.length)} de ${filtered.length} variantes`
              : "No hay variantes que coincidan con estos filtros."}
          </span>
          {visibleCount < filtered.length ? (
            <button
              type="button"
              className="rounded-lg border border-border px-3 py-2 font-medium text-ink hover:bg-muted"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              Ver más
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
