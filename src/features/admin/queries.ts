import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LOW_STOCK_LIMIT } from "@/features/admin/inventory";
import type {
  CategoryRow,
  OrderItemRow,
  OrderRow,
  ProductImageRow,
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
  uploadedImages: ProductImageRow[];
}

export interface OrderWithItems extends OrderRow {
  items: OrderItemRow[];
}

export interface CustomerSummary extends ProfileRow {
  orders_count: number;
  total_spent_cents: number;
}

const READ_ERROR = "No se pudieron consultar todos los datos del panel.";
const PAGE_SIZE = 500;

// Los listados filtran en el navegador. Lee páginas con orden estable hasta
// alcanzar el total, incluso cuando Supabase limita el tamaño de respuesta.
async function readRows<T>(
  readPage: (from: number, to: number) => PromiseLike<{
    count: number | null;
    data: T[] | null;
    error: unknown;
  }>
): Promise<T[]> {
  const rows: T[] = [];
  let total: number | undefined;
  do {
    const { data, error, count } = await readPage(rows.length, rows.length + PAGE_SIZE - 1);
    if (error || !data || count === null || (total !== undefined && count !== total)) {
      throw new Error(READ_ERROR);
    }
    total = count;
    if (data.length === 0 && rows.length < total) throw new Error(READ_ERROR);
    rows.push(...data);
  } while (rows.length < total);
  return rows;
}

type AdminClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function readCategories(supabase: AdminClient) {
  return readRows((from, to) =>
    supabase.from("categories").select("*", { count: "exact" })
      .order("sort_order").order("name").order("id").range(from, to)
  );
}

function readVariants(supabase: AdminClient, productId?: string) {
  return readRows((from, to) => {
    const query = supabase.from("product_variants").select("*", { count: "exact" });
    if (productId) query.eq("product_id", productId);
    return query.order("sort_order").order("created_at").order("id").range(from, to);
  });
}

async function readProductImagesSafe(
  supabase: AdminClient,
  productId?: string
): Promise<ProductImageRow[]> {
  try {
    const query = supabase
      .from("product_images")
      .select("*")
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (productId) query.eq("product_id", productId);
    const { data, error } = await query;
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
  const supabase = await createSupabaseServerClient();

  const options = { count: "exact", head: true } as const;
  const results = await Promise.all([
    supabase.from("products").select("id", options),
    supabase.from("products").select("id", options).eq("status", "active"),
    supabase.from("product_variants").select("id", options)
      .eq("is_active", true).lte("stock_quantity", LOW_STOCK_LIMIT),
    supabase.from("orders").select("id", options),
    supabase.from("orders").select("id", options)
      .in("status", ["pending", "confirmed", "preparing"]),
    supabase.from("profiles").select("id", options).eq("role", "cliente"),
  ]);

  const [productsCount, activeProductsCount, lowStockCount, ordersCount, pendingOrdersCount, customersCount] =
    results.map(({ count, error }) => {
      if (error || count === null) throw new Error(READ_ERROR);
      return count;
    });

  return { productsCount, activeProductsCount, lowStockCount, ordersCount, pendingOrdersCount, customersCount };
}

export async function getAdminCatalogData(): Promise<{
  categories: CategoryRow[];
  products: ProductWithVariants[];
}> {
  const supabase = await createSupabaseServerClient();

  const [categories, productsData, variantsData, imagesData] = await Promise.all([
    readCategories(supabase),
    readRows((from, to) =>
      supabase.from("products").select("*", { count: "exact" })
        .order("created_at", { ascending: false }).order("id").range(from, to)
    ),
    readVariants(supabase),
    readProductImagesSafe(supabase),
  ]);
  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  const variantsByProductId = new Map<string, ProductVariantRow[]>();
  for (const variant of variantsData) {
    const existing = variantsByProductId.get(variant.product_id) ?? [];
    existing.push(variant);
    variantsByProductId.set(variant.product_id, existing);
  }

  const imagesByProductId = new Map<string, ProductImageRow[]>();
  for (const img of imagesData) {
    const existing = imagesByProductId.get(img.product_id) ?? [];
    existing.push(img);
    imagesByProductId.set(img.product_id, existing);
  }

  const products: ProductWithVariants[] = productsData.map((product) => ({
    ...product,
    category_name: product.category_id
      ? (categoryNameById.get(product.category_id) ?? null)
      : null,
    variants: variantsByProductId.get(product.id) ?? [],
    uploadedImages: imagesByProductId.get(product.id) ?? [],
  }));

  return { categories, products };
}

export async function getAdminProductById(productId: string): Promise<{
  product: ProductWithVariants | null;
  categories: CategoryRow[];
}> {
  const supabase = await createSupabaseServerClient();

  const [categories, { data: productData, error }, variants, uploadedImages] =
    await Promise.all([
      readCategories(supabase),
      supabase.from("products").select("*").eq("id", productId).maybeSingle(),
      readVariants(supabase, productId),
      readProductImagesSafe(supabase, productId),
    ]);

  if (error) throw new Error(READ_ERROR);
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
      variants,
      uploadedImages,
    },
  };
}

export async function getAdminOrdersData(): Promise<OrderWithItems[]> {
  const supabase = await createSupabaseServerClient();

  const [ordersData, itemsData] = await Promise.all([
    readRows((from, to) =>
      supabase.from("orders").select("*", { count: "exact" })
        .order("created_at", { ascending: false }).order("id").range(from, to)
    ),
    readRows((from, to) =>
      supabase.from("order_items").select("*", { count: "exact" })
        .order("id").range(from, to)
    ),
  ]);

  const itemsByOrderId = new Map<string, OrderItemRow[]>();
  for (const item of itemsData) {
    const existing = itemsByOrderId.get(item.order_id) ?? [];
    existing.push(item);
    itemsByOrderId.set(item.order_id, existing);
  }

  return ordersData.map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));
}

export async function getAdminCustomersData(): Promise<CustomerSummary[]> {
  const supabase = await createSupabaseServerClient();

  const [profilesData, ordersData] = await Promise.all([
    readRows((from, to) =>
      supabase.from("profiles").select("*", { count: "exact" })
        .order("created_at", { ascending: false }).order("id").range(from, to)
    ),
    readRows((from, to) =>
      supabase.from("orders").select("user_id, total_cents, status, payment_status", { count: "exact" })
        .order("id").range(from, to)
    ),
  ]);

  const statsByUser = new Map<
    string,
    { count: number; totalCents: number }
  >();

  for (const order of ordersData) {
    if (!order.user_id) continue;
    const current = statsByUser.get(order.user_id) ?? { count: 0, totalCents: 0 };
    current.count += 1;
    if (order.status !== "cancelled" && order.payment_status === "paid") {
      current.totalCents += order.total_cents;
    }
    statsByUser.set(order.user_id, current);
  }

  return profilesData.map((profile) => {
    const stats = statsByUser.get(profile.id) ?? { count: 0, totalCents: 0 };
    return {
      ...profile,
      orders_count: stats.count,
      total_spent_cents: stats.totalCents,
    };
  });
}
