import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { LogOut, Package, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { requireAuth } from "@/features/auth/guards";
import { ProfileForm } from "@/features/account/components/profile-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OrderItemRow, OrderRow, OrderStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Mi cuenta",
  description: "Gestiona tus datos personales y consulta tus pedidos en Trendy.",
};

interface AccountPageProps {
  searchParams: Promise<{ error?: string; mensaje?: string }>;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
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

async function AccountContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mensaje?: string }>;
}) {
  const [auth, params] = await Promise.all([
    requireAuth("/cuenta"),
    searchParams,
  ]);

  const supabase = await createSupabaseServerClient();

  // Consulta protegida en doble capa: filtro explícito por auth.userId + RLS (user_id = auth.uid())
  const { data: ordersData, error: ordersError } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false });

  if (ordersError) throw new Error("No se pudieron consultar tus pedidos.");
  const orders: OrderRow[] = ordersData;
  const orderIds = orders.map((order) => order.id);

  let itemsByOrderId = new Map<string, OrderItemRow[]>();
  if (orderIds.length > 0) {
    const { data: itemsData, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .in("order_id", orderIds);

    if (itemsError) throw new Error("No se pudo cargar el detalle de tus pedidos.");
    itemsByOrderId = itemsData.reduce((acc, item) => {
      const list = acc.get(item.order_id) ?? [];
      list.push(item);
      acc.set(item.order_id, list);
      return acc;
    }, new Map<string, OrderItemRow[]>());
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6 lg:px-10">
      {params.error === "acceso-denegado" ? (
        <div
          role="alert"
          className="mb-6 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          No tienes permisos de administrador para acceder a esa sección.
        </div>
      ) : null}

      {params.mensaje === "contrasena-actualizada" ? (
        <div
          role="status"
          className="mb-6 rounded-md border border-wine/20 bg-blush px-4 py-3 text-sm text-wine"
        >
          Tu contraseña se actualizó correctamente.
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-rose">
            Portal de cliente
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-wine">
            Hola, {auth.profile.full_name || auth.email}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Administra tus datos personales y revisa únicamente tus propios pedidos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {auth.role === "admin" ? (
            <Link
              href="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-wine/30 bg-blush px-3.5 text-sm font-medium text-wine transition-colors hover:bg-blush-deep"
            >
              <ShieldCheck className="size-4" />
              Ir al panel admin
            </Link>
          ) : null}

          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="lg" className="h-9 px-3.5">
              <LogOut className="size-4" />
              Cerrar sesión
            </Button>
          </form>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="perfil-heading"
          className="rounded-lg border border-border bg-white p-6 lg:col-span-5"
        >
          <div className="mb-5 flex items-center gap-2.5">
            <UserRound className="size-5 text-wine" strokeWidth={1.6} />
            <h2 id="perfil-heading" className="font-serif text-xl font-medium text-wine">
              Mis datos
            </h2>
          </div>

          <ProfileForm
            email={auth.email}
            initialFullName={auth.profile.full_name ?? ""}
            initialPhone={auth.profile.phone ?? ""}
          />
        </section>

        <section
          aria-labelledby="pedidos-heading"
          className="rounded-lg border border-border bg-white p-6 lg:col-span-7"
        >
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Package className="size-5 text-wine" strokeWidth={1.6} />
              <h2 id="pedidos-heading" className="font-serif text-xl font-medium text-wine">
                Mis pedidos
              </h2>
            </div>
            <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-wine">
              {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-nude/50 px-5 py-10 text-center">
              <p className="text-sm font-medium text-ink">
                Aún no tienes pedidos registrados.
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Cuando realices una compra en Trendy, podrás ver aquí su estado y detalle.
              </p>
              <Link
                href="/maquillaje"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-wine-hover"
              >
                Explorar la tienda
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const items = itemsByOrderId.get(order.id) ?? [];
                return (
                  <article
                    key={order.id}
                    className="rounded-md border border-border bg-nude/30 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                      <div>
                        <p className="text-sm font-semibold text-wine">
                          Pedido {order.order_number}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {new Date(order.created_at).toLocaleDateString("es-PE", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-wine">
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </span>
                        <p className="mt-1 text-sm font-semibold text-ink">
                          {formatCurrency(order.total_cents, order.currency)}
                        </p>
                      </div>
                    </div>

                    {items.length > 0 ? (
                      <ul className="mt-3 space-y-1.5 text-xs text-ink-muted">
                        {items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span>
                              {item.quantity}x {item.product_name} ({item.variant_name})
                            </span>
                            <span className="font-medium text-ink">
                              {formatCurrency(item.line_total_cents, order.currency)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AccountPage({ searchParams }: AccountPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="h-64 animate-pulse rounded-lg bg-nude" />
        </div>
      }
    >
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}
