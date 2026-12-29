import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CategoryRow,
  OrderItemRow,
  OrderRow,
  ProductRow,
  ProductVariantRow,
  ProfileRow,
} from "@/types/database";

export interface AdminDashboardMetrics {
  productsCount: number;
  activeProductsCount: number;
  lowStockCount: number;
  ordersCount: number;
  pendingOrdersCount: number;
  customersCount: number;
}

export interface ProductWithVariants extends ProductRow {
  category_name: string | null;
  variants: ProductVariantRow[];
}

export interface OrderWithItems extends OrderRow {
  items: OrderItemRow[];
}

export interface CustomerSummary extends ProfileRow {
  orders_count: number;
  total_spent_cents: number;
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
  const supabase = await createSupabaseServerClient();

  const [
    { data: products },
    { data: variants },
    { data: orders },
    { count: customersCount },
  ] = await Promise.all([
    supabase.from("products").select("id, status"),
    supabase.from("product_variants").select("id, stock_quantity, is_active"),
    supabase.from("orders").select("id, status"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "cliente"),
  ]);

  const productList = products ?? [];
  const variantList = variants ?? [];
  const orderList = orders ?? [];

  return {
    productsCount: productList.length,
    activeProductsCount: productList.filter((p) => p.status === "active").length,
    lowStockCount: variantList.filter(
      (v) => v.is_active && v.stock_quantity <= 5
    ).length,
    ordersCount: orderList.length,
    pendingOrdersCount: orderList.filter(
      (o) => o.status === "pending" || o.status === "confirmed" || o.status === "preparing"
    ).length,
    customersCount: customersCount ?? 0,
  };
}

export async function getAdminCatalogData(): Promise<{
  categories: CategoryRow[];
  products: ProductWithVariants[];
}> {
  const supabase = await createSupabaseServerClient();

  const [{ data: categoriesData }, { data: productsData }, { data: variantsData }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("product_variants")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  const categories = categoriesData ?? [];
  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  const variantsByProductId = new Map<string, ProductVariantRow[]>();
  for (const variant of variantsData ?? []) {
    const existing = variantsByProductId.get(variant.product_id) ?? [];
    existing.push(variant);
    variantsByProductId.set(variant.product_id, existing);
  }

  const products: ProductWithVariants[] = (productsData ?? []).map((product) => ({
    ...product,
    category_name: product.category_id
      ? (categoryNameById.get(product.category_id) ?? null)
      : null,
    variants: variantsByProductId.get(product.id) ?? [],
  }));

  return { categories, products };
}

export async function getAdminProductById(productId: string): Promise<{
  product: ProductWithVariants | null;
  categories: CategoryRow[];
}> {
  const supabase = await createSupabaseServerClient();

  const [{ data: categoriesData }, { data: productData }, { data: variantsData }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase.from("products").select("*").eq("id", productId).maybeSingle(),
      supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", productId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  const categories = categoriesData ?? [];
  if (!productData) {
    return { product: null, categories };
  }

  const categoryName =
    categories.find((c) => c.id === productData.category_id)?.name ?? null;

  return {
    categories,
    product: {
      ...productData,
      category_name: categoryName,
      variants: variantsData ?? [],
    },
  };
}

export async function getAdminOrdersData(): Promise<OrderWithItems[]> {
  const supabase = await createSupabaseServerClient();

  const [{ data: ordersData }, { data: itemsData }] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("order_items").select("*"),
  ]);

  const itemsByOrderId = new Map<string, OrderItemRow[]>();
  for (const item of itemsData ?? []) {
    const existing = itemsByOrderId.get(item.order_id) ?? [];
    existing.push(item);
    itemsByOrderId.set(item.order_id, existing);
  }

  return (ordersData ?? []).map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));
}

export async function getAdminCustomersData(): Promise<CustomerSummary[]> {
  const supabase = await createSupabaseServerClient();

  const [{ data: profilesData }, { data: ordersData }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("orders").select("user_id, total_cents, status"),
  ]);

  const statsByUser = new Map<
    string,
    { count: number; totalCents: number }
  >();

  for (const order of ordersData ?? []) {
    if (!order.user_id) continue;
    const current = statsByUser.get(order.user_id) ?? { count: 0, totalCents: 0 };
    current.count += 1;
    if (order.status !== "cancelled") {
      current.totalCents += order.total_cents;
    }
    statsByUser.set(order.user_id, current);
  }

  return (profilesData ?? []).map((profile) => {
    const stats = statsByUser.get(profile.id) ?? { count: 0, totalCents: 0 };
    return {
      ...profile,
      orders_count: stats.count,
      total_spent_cents: stats.totalCents,
    };
  });
}
