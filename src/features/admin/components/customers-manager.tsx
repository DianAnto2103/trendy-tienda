"use client";

import { useState } from "react";
import type { CustomerSummary } from "@/features/admin/queries";

interface CustomersManagerProps {
  customers: CustomerSummary[];
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export function CustomersManager({ customers }: CustomersManagerProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "cliente" | "admin">("all");

  const filtered = customers.filter((customer) => {
    if (roleFilter !== "all" && customer.role !== roleFilter) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      customer.email.toLowerCase().includes(q) ||
      (customer.full_name ?? "").toLowerCase().includes(q) ||
      (customer.phone ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <select
          aria-label="Filtrar por rol"
          value={roleFilter}
          onChange={(e) =>
            setRoleFilter(e.target.value as "all" | "cliente" | "admin")
          }
          className="h-10 rounded-md border border-input bg-white px-3 text-sm text-ink sm:w-56"
        >
          <option value="all">Todas las cuentas ({customers.length})</option>
          <option value="cliente">Solo clientes</option>
          <option value="admin">Solo administradores</option>
        </select>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, correo o teléfono..."
          aria-label="Buscar clientes"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm sm:w-80"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-white p-10 text-center text-sm text-ink-muted">
          No hay usuarios registrados que coincidan con tu búsqueda.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-nude/50 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Teléfono</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Pedidos</th>
                <th className="px-4 py-3">Total comprado</th>
                <th className="px-4 py-3">Registro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((customer) => (
                <tr key={customer.id} className="hover:bg-nude/20">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">
                      {customer.full_name || "Sin nombre"}
                    </p>
                    <p className="text-xs text-ink-muted">{customer.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {customer.phone || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        customer.role === "admin"
                          ? "rounded-full bg-wine px-2.5 py-0.5 text-xs font-medium text-primary-foreground"
                          : "rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-wine"
                      }
                    >
                      {customer.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">
                    {customer.orders_count}
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">
                    {formatCurrency(customer.total_spent_cents)}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {new Date(customer.created_at).toLocaleDateString("es-PE", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
