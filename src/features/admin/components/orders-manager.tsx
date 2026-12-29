"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  updateOrderStatusAction,
  type AdminActionState,
} from "@/features/admin/actions";
import type { OrderWithItems } from "@/features/admin/queries";
import type { OrderStatus, PaymentStatus } from "@/types/database";

interface OrdersManagerProps {
  orders: OrderWithItems[];
}

const INITIAL_STATE: AdminActionState = {};

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pendiente",
  paid: "Pagado",
  failed: "Fallido",
  refunded: "Reembolsado",
};

function formatCurrency(cents: number, currency: string): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat("es-PE", {
      style: "currency",
      currency: currency || "PEN",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function OrderRowCard({ order }: { order: OrderWithItems }) {
  const [state, formAction, isPending] = useActionState(
    updateOrderStatusAction,
    INITIAL_STATE
  );

  return (
    <article className="rounded-lg border border-border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-lg font-medium text-wine">
              Pedido {order.order_number}
            </h2>
            <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-wine">
              {ORDER_STATUS_LABELS[order.status]}
            </span>
            <span className="rounded-full bg-nude px-2.5 py-0.5 text-xs font-medium text-ink">
              Pago: {PAYMENT_STATUS_LABELS[order.payment_status]}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {order.customer_name} · {order.customer_email} · {order.customer_phone}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Fecha:{" "}
            {new Date(order.created_at).toLocaleString("es-PE", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        <div className="text-right">
          <p className="font-serif text-2xl font-medium text-wine">
            {formatCurrency(order.total_cents, order.currency)}
          </p>
          <p className="text-xs text-ink-muted">
            Subtotal {formatCurrency(order.subtotal_cents, order.currency)} · Envío{" "}
            {formatCurrency(order.shipping_cents, order.currency)}
          </p>
        </div>
      </div>

      {order.items.length > 0 ? (
        <div className="mt-3 rounded-md bg-nude/40 p-3">
          <p className="mb-1.5 text-xs font-semibold text-ink">
            Productos ({order.items.length})
          </p>
          <ul className="space-y-1 text-xs text-ink-muted">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span>
                  {item.quantity}x {item.product_name} ({item.variant_name})
                  {item.sku ? ` · SKU ${item.sku}` : ""}
                </span>
                <span className="font-medium text-ink">
                  {formatCurrency(item.line_total_cents, order.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <form
        action={formAction}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
      >
        <input type="hidden" name="orderId" value={order.id} />

        <div className="sm:col-span-3">
          <label
            htmlFor={`order-status-${order.id}`}
            className="block text-xs font-medium text-ink"
          >
            Estado del pedido
          </label>
          <select
            id={`order-status-${order.id}`}
            name="status"
            defaultValue={order.status}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink"
          >
            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor={`payment-status-${order.id}`}
            className="block text-xs font-medium text-ink"
          >
            Estado del pago
          </label>
          <select
            id={`payment-status-${order.id}`}
            name="paymentStatus"
            defaultValue={order.payment_status}
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink"
          >
            {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor={`order-notes-${order.id}`}
            className="block text-xs font-medium text-ink"
          >
            Notas internas
          </label>
          <input
            id={`order-notes-${order.id}`}
            name="notes"
            type="text"
            defaultValue={order.notes ?? ""}
            placeholder="Observaciones de despacho o seguimiento"
            className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-ink"
          />
        </div>

        <div className="sm:col-span-2 sm:flex sm:justify-end">
          <Button type="submit" size="sm" disabled={isPending} className="h-9 w-full sm:w-auto px-4">
            {isPending ? "Guardando..." : "Actualizar"}
          </Button>
        </div>
      </form>

      {state.error ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="mt-2 text-xs text-wine">
          {state.success}
        </p>
      ) : null}
    </article>
  );
}

export function OrdersManager({ orders }: OrdersManagerProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = orders.filter((order) => {
    if (statusFilter !== "all" && order.status !== statusFilter) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      order.order_number.toLowerCase().includes(q) ||
      order.customer_name.toLowerCase().includes(q) ||
      order.customer_email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-white px-3 text-sm text-ink"
          >
            <option value="all">Todos los estados ({orders.length})</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por código, cliente o correo..."
          aria-label="Buscar pedidos"
          className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm sm:w-80"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-white p-10 text-center text-sm text-ink-muted">
          No hay pedidos que coincidan con los filtros actuales.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <OrderRowCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
