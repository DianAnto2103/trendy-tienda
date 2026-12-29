"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/features/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  OrderStatus,
  PaymentStatus,
  ProductStatus,
} from "@/types/database";

export interface AdminActionState {
  error?: string;
  success?: string;
}

const VALID_PRODUCT_STATUSES: ProductStatus[] = ["draft", "active", "archived"];
const VALID_ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "cancelled",
];
const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parsePriceToCents(raw: FormDataEntryValue | null): number | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

function parseNonNegativeInt(raw: FormDataEntryValue | null): number | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}

function revalidateAdminCatalog() {
  revalidatePath("/admin");
  revalidatePath("/admin/productos");
  revalidatePath("/admin/colecciones");
  revalidatePath("/admin/inventario");
  revalidatePath("/maquillaje");
  revalidatePath("/catalogo");
}

export async function createCategoryAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (name.length < 2) {
    return { error: "El nombre de la categoría debe tener al menos 2 caracteres." };
  }

  const slug = slugify(name);
  if (!slug) {
    return { error: "No se pudo generar un identificador válido para la categoría." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("categories").insert({
    name,
    slug,
    description: description || null,
    is_active: true,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe una categoría con ese nombre o slug." };
    }
    return { error: "No se pudo crear la categoría." };
  }

  revalidateAdminCatalog();
  return { success: `Categoría "${name}" creada.` };
}

export async function createProductAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const shortDescription = String(formData.get("shortDescription") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const priceCents = parsePriceToCents(formData.get("price"));
  const compareAtCents = parsePriceToCents(formData.get("compareAtPrice"));
  const status = String(formData.get("status") ?? "draft") as ProductStatus;
  const isFeatured = formData.get("isFeatured") === "on";

  const initialVariantName =
    String(formData.get("variantName") ?? "").trim() || "Estándar";
  const initialSku = String(formData.get("sku") ?? "").trim() || null;
  const initialShadeHex = String(formData.get("shadeHex") ?? "").trim() || null;
  const initialStock = parseNonNegativeInt(formData.get("stock")) ?? 0;

  if (name.length < 2) {
    return { error: "El nombre del producto debe tener al menos 2 caracteres." };
  }

  const slug = slugify(rawSlug || name);
  if (!slug) {
    return { error: "El slug del producto no es válido." };
  }

  if (priceCents === null) {
    return { error: "Ingresa un precio válido mayor o igual a 0." };
  }

  if (!VALID_PRODUCT_STATUSES.includes(status)) {
    return { error: "Estado de producto no válido." };
  }

  if (initialShadeHex && !/^#[0-9A-Fa-f]{6}$/.test(initialShadeHex)) {
    return { error: "El color hex debe tener el formato #RRGGBB (ej. #C97B7D)." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: createdProduct, error: productError } = await supabase
    .from("products")
    .insert({
      name,
      slug,
      category_id: categoryId || null,
      short_description: shortDescription || null,
      description: description || null,
      base_price_cents: priceCents,
      compare_at_price_cents: compareAtCents,
      status,
      is_featured: isFeatured,
    })
    .select("id")
    .single();

  if (productError || !createdProduct) {
    if (productError?.code === "23505") {
      return { error: "Ya existe un producto con ese slug." };
    }
    return { error: "No se pudo crear el producto." };
  }

  const { error: variantError } = await supabase
    .from("product_variants")
    .insert({
      product_id: createdProduct.id,
      name: initialVariantName,
      sku: initialSku,
      shade_hex: initialShadeHex,
      price_cents: null,
      stock_quantity: initialStock,
      is_active: true,
    });

  if (variantError) {
    return {
      error:
        "Producto creado, pero hubo un error al crear su variante inicial (verifica que el SKU no esté repetido).",
    };
  }

  revalidateAdminCatalog();
  return { success: `Producto "${name}" creado correctamente.` };
}

export async function updateProductAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const productId = String(formData.get("productId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const shortDescription = String(formData.get("shortDescription") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const priceCents = parsePriceToCents(formData.get("price"));
  const compareAtCents = parsePriceToCents(formData.get("compareAtPrice"));
  const status = String(formData.get("status") ?? "") as ProductStatus;
  const isFeatured = formData.get("isFeatured") === "on";

  if (!productId) {
    return { error: "Identificador de producto inválido." };
  }

  if (name.length < 2) {
    return { error: "El nombre del producto debe tener al menos 2 caracteres." };
  }

  if (priceCents === null) {
    return { error: "Ingresa un precio válido mayor o igual a 0." };
  }

  if (!VALID_PRODUCT_STATUSES.includes(status)) {
    return { error: "Estado de producto no válido." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("products")
    .update({
      name,
      category_id: categoryId || null,
      short_description: shortDescription || null,
      description: description || null,
      base_price_cents: priceCents,
      compare_at_price_cents: compareAtCents,
      status,
      is_featured: isFeatured,
    })
    .eq("id", productId);

  if (error) {
    return { error: "No se pudo actualizar el producto." };
  }

  revalidateAdminCatalog();
  return { success: "Producto actualizado correctamente." };
}

export async function deleteProductAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const productId = String(formData.get("productId") ?? "").trim();
  if (!productId) {
    return { error: "Identificador de producto inválido." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);

  if (error) {
    return { error: "No se pudo eliminar el producto." };
  }

  revalidateAdminCatalog();
  return { success: "Producto eliminado." };
}

export async function createVariantAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const productId = String(formData.get("productId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim() || null;
  const shadeHex = String(formData.get("shadeHex") ?? "").trim() || null;
  const presentation = String(formData.get("presentation") ?? "").trim() || null;
  const priceCents = parsePriceToCents(formData.get("price"));
  const stockQuantity = parseNonNegativeInt(formData.get("stock"));

  if (!productId || name.length < 1) {
    return { error: "El nombre de la variante es obligatorio." };
  }

  if (stockQuantity === null) {
    return { error: "El stock debe ser un número entero mayor o igual a 0." };
  }

  if (shadeHex && !/^#[0-9A-Fa-f]{6}$/.test(shadeHex)) {
    return { error: "El color hex debe tener el formato #RRGGBB." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("product_variants").insert({
    product_id: productId,
    name,
    sku,
    shade_hex: shadeHex,
    presentation,
    price_cents: priceCents,
    stock_quantity: stockQuantity,
    is_active: true,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "El SKU ingresado ya pertenece a otra variante." };
    }
    return { error: "No se pudo agregar la variante." };
  }

  revalidateAdminCatalog();
  return { success: `Variante "${name}" agregada.` };
}

export async function updateVariantStockAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const variantId = String(formData.get("variantId") ?? "").trim();
  const stockQuantity = parseNonNegativeInt(formData.get("stock"));
  const priceCents = parsePriceToCents(formData.get("price"));
  const isActive = formData.get("isActive") === "true";

  if (!variantId) {
    return { error: "Variante inválida." };
  }

  if (stockQuantity === null) {
    return { error: "El stock debe ser un entero mayor o igual a 0." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("product_variants")
    .update({
      stock_quantity: stockQuantity,
      price_cents: priceCents,
      is_active: isActive,
    })
    .eq("id", variantId);

  if (error) {
    return { error: "No se pudo actualizar el stock de la variante." };
  }

  revalidateAdminCatalog();
  return { success: "Stock y variante actualizados." };
}

export async function deleteVariantAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const variantId = String(formData.get("variantId") ?? "").trim();
  if (!variantId) {
    return { error: "Variante inválida." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("product_variants")
    .delete()
    .eq("id", variantId);

  if (error) {
    return { error: "No se pudo eliminar la variante." };
  }

  revalidateAdminCatalog();
  return { success: "Variante eliminada." };
}

export async function updateOrderStatusAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const orderId = String(formData.get("orderId") ?? "").trim();
  const status = String(formData.get("status") ?? "") as OrderStatus;
  const paymentStatus = String(
    formData.get("paymentStatus") ?? ""
  ) as PaymentStatus;
  const notes = String(formData.get("notes") ?? "").trim();

  if (!orderId) {
    return { error: "Pedido inválido." };
  }

  if (!VALID_ORDER_STATUSES.includes(status)) {
    return { error: "Estado del pedido no válido." };
  }

  if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
    return { error: "Estado de pago no válido." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("orders")
    .update({
      status,
      payment_status: paymentStatus,
      notes: notes || null,
    })
    .eq("id", orderId);

  if (error) {
    return { error: "No se pudo actualizar el pedido." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/cuenta");
  return { success: "Estado del pedido actualizado." };
}

function parseCsvLine(line: string, delimiter: "," | ";"): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseCsvContent(rawText: string): {
  headers: string[];
  rows: Array<{ lineNumber: number; values: Record<string, string> }>;
} {
  const cleanText = rawText.replace(/^\uFEFF/, "");
  const rawLines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length < 2) {
    return { headers: [], rows: [] };
  }

  const headerLine = rawLines[0];
  const commaCount = (headerLine.match(/,/g) ?? []).length;
  const semiCount = (headerLine.match(/;/g) ?? []).length;
  const delimiter: "," | ";" = semiCount > commaCount ? ";" : ",";

  const headers = parseCsvLine(headerLine, delimiter).map((h) =>
    h
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "_")
  );

  const rows: Array<{ lineNumber: number; values: Record<string, string> }> = [];
  for (let i = 1; i < rawLines.length; i += 1) {
    const cols = parseCsvLine(rawLines[i], delimiter);
    const values: Record<string, string> = {};
    headers.forEach((header, idx) => {
      values[header] = cols[idx] ?? "";
    });
    rows.push({ lineNumber: i + 1, values });
  }

  return { headers, rows };
}

function pickField(
  row: Record<string, string>,
  keys: string[]
): string {
  for (const k of keys) {
    const val = row[k];
    if (val !== undefined && val !== "") {
      return val.trim();
    }
  }
  return "";
}

export async function importProductsCsvAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona un archivo .csv válido." };
  }

  if (file.size > 2 * 1024 * 1024) {
    return { error: "El archivo CSV no debe superar los 2 MB." };
  }

  if (!file.name.toLowerCase().endsWith(".csv")) {
    return { error: "El archivo debe tener extensión .csv." };
  }

  const text = await file.text();
  const { headers, rows } = parseCsvContent(text);

  if (headers.length === 0 || rows.length === 0) {
    return {
      error:
        "El CSV está vacío o no tiene filas de datos debajo del encabezado.",
    };
  }

  if (rows.length > 500) {
    return {
      error: "Máximo 500 filas por importación. Divide el archivo en lotes más pequeños.",
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: existingCategories } = await supabase
    .from("categories")
    .select("id, name, slug");

  const categoryMap = new Map<string, string>();
  for (const cat of existingCategories ?? []) {
    categoryMap.set(cat.slug.toLowerCase(), cat.id);
    categoryMap.set(cat.name.toLowerCase(), cat.id);
  }

  let createdProducts = 0;
  let updatedProducts = 0;
  let upsertedVariants = 0;
  const rowErrors: string[] = [];

  for (const { lineNumber, values } of rows) {
    const name = pickField(values, ["nombre", "name", "producto"]);
    const rawSlug = pickField(values, ["slug"]);
    const categoryText = pickField(values, ["categoria", "category"]);
    if (!name && categoryText.toUpperCase() === "TOTAL") {
      continue;
    }
    const shortDescription = pickField(values, [
      "descripcion_corta",
      "short_description",
      "descripcion",
    ]);
    const rawPrice = pickField(values, [
      "precio",
      "price",
      "precio_base",
      "precio_(s/)",
    ]);
    const rawStatus = pickField(values, ["estado", "status"]).toLowerCase();
    const rawFeatured = pickField(values, ["destacado", "is_featured"]).toLowerCase();
    const variantName =
      pickField(values, ["variante", "variant_name", "tono"]) || "Estándar";
    const sku = pickField(values, ["sku"]) || null;
    const shadeHex = pickField(values, ["color_hex", "shade_hex", "color"]) || null;
    const rawStock = pickField(values, ["stock", "stock_quantity", "cantidad"]);

    if (name.length < 2) {
      rowErrors.push(`Fila ${lineNumber}: falta el nombre del producto.`);
      continue;
    }

    const slug = slugify(rawSlug || name);
    if (!slug) {
      rowErrors.push(`Fila ${lineNumber}: no se pudo generar slug para "${name}".`);
      continue;
    }

    const priceCents = parsePriceToCents(rawPrice);
    if (priceCents === null) {
      rowErrors.push(`Fila ${lineNumber}: precio inválido ("${rawPrice}").`);
      continue;
    }

    const stockQuantity = rawStock ? parseNonNegativeInt(rawStock) : 0;
    if (stockQuantity === null) {
      rowErrors.push(`Fila ${lineNumber}: stock inválido ("${rawStock}").`);
      continue;
    }

    if (shadeHex && !/^#[0-9A-Fa-f]{6}$/.test(shadeHex)) {
      rowErrors.push(`Fila ${lineNumber}: color_hex inválido ("${shadeHex}").`);
      continue;
    }

    const status: ProductStatus = VALID_PRODUCT_STATUSES.includes(
      rawStatus as ProductStatus
    )
      ? (rawStatus as ProductStatus)
      : "active";

    const isFeatured = ["1", "true", "si", "sí", "yes"].includes(rawFeatured);

    let categoryId: string | null = null;
    if (categoryText) {
      const key = categoryText.toLowerCase();
      const catSlug = slugify(categoryText);
      categoryId = categoryMap.get(key) ?? categoryMap.get(catSlug) ?? null;

      if (!categoryId && catSlug) {
        const { data: newCat } = await supabase
          .from("categories")
          .insert({ name: categoryText, slug: catSlug, is_active: true })
          .select("id")
          .single();
        if (newCat) {
          categoryId = newCat.id;
          categoryMap.set(key, newCat.id);
          categoryMap.set(catSlug, newCat.id);
        }
      }
    }

    const { data: existingProduct } = await supabase
      .from("products")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    let productId: string;
    if (existingProduct) {
      const { error: updErr } = await supabase
        .from("products")
        .update({
          name,
          category_id: categoryId,
          short_description: shortDescription || null,
          base_price_cents: priceCents,
          status,
          is_featured: isFeatured,
        })
        .eq("id", existingProduct.id);

      if (updErr) {
        rowErrors.push(`Fila ${lineNumber}: no se pudo actualizar "${name}".`);
        continue;
      }
      productId = existingProduct.id;
      updatedProducts += 1;
    } else {
      const { data: insertedProduct, error: insErr } = await supabase
        .from("products")
        .insert({
          name,
          slug,
          category_id: categoryId,
          short_description: shortDescription || null,
          base_price_cents: priceCents,
          status,
          is_featured: isFeatured,
        })
        .select("id")
        .single();

      if (insErr || !insertedProduct) {
        rowErrors.push(`Fila ${lineNumber}: no se pudo crear "${name}".`);
        continue;
      }
      productId = insertedProduct.id;
      createdProducts += 1;
    }

    let existingVariantId: string | null = null;
    if (sku) {
      const { data: bySku } = await supabase
        .from("product_variants")
        .select("id")
        .eq("sku", sku)
        .maybeSingle();
      if (bySku) existingVariantId = bySku.id;
    }

    if (!existingVariantId) {
      const { data: byName } = await supabase
        .from("product_variants")
        .select("id")
        .eq("product_id", productId)
        .eq("name", variantName)
        .maybeSingle();
      if (byName) existingVariantId = byName.id;
    }

    if (existingVariantId) {
      const { error: vUpdErr } = await supabase
        .from("product_variants")
        .update({
          product_id: productId,
          name: variantName,
          sku,
          shade_hex: shadeHex,
          price_cents: priceCents,
          stock_quantity: stockQuantity,
          is_active: true,
        })
        .eq("id", existingVariantId);

      if (vUpdErr) {
        rowErrors.push(`Fila ${lineNumber}: error al actualizar variante "${variantName}".`);
        continue;
      }
    } else {
      const { error: vInsErr } = await supabase
        .from("product_variants")
        .insert({
          product_id: productId,
          name: variantName,
          sku,
          shade_hex: shadeHex,
          price_cents: null,
          stock_quantity: stockQuantity,
          is_active: true,
        });

      if (vInsErr) {
        rowErrors.push(`Fila ${lineNumber}: error al crear variante "${variantName}".`);
        continue;
      }
    }
    upsertedVariants += 1;
  }

  revalidateAdminCatalog();

  const summary = `Importación completada: ${createdProducts} productos creados, ${updatedProducts} actualizados y ${upsertedVariants} variantes/stock procesados.`;
  if (rowErrors.length > 0) {
    const preview = rowErrors.slice(0, 4).join(" | ");
    const extra = rowErrors.length > 4 ? ` (+${rowErrors.length - 4} más)` : "";
    return {
      error: `${summary} Errores: ${preview}${extra}`,
    };
  }

  return { success: summary };
}

export async function bulkAssignCollectionAction(
  productIds: string[],
  categoryId: string | null
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const cleanIds = productIds.filter(Boolean);
  if (cleanIds.length === 0) {
    return { error: "Selecciona al menos un producto." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("products")
    .update({ category_id: categoryId || null })
    .in("id", cleanIds);

  if (error) {
    return { error: "No se pudo asignar la colección a los productos seleccionados." };
  }

  revalidateAdminCatalog();
  return {
    success: `${cleanIds.length} ${
      cleanIds.length === 1 ? "producto actualizado" : "productos actualizados"
    } en la colección.`,
  };
}

export async function bulkUpdateProductStatusAction(
  productIds: string[],
  status: ProductStatus
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const cleanIds = productIds.filter(Boolean);
  if (cleanIds.length === 0) {
    return { error: "Selecciona al menos un producto." };
  }
  if (!VALID_PRODUCT_STATUSES.includes(status)) {
    return { error: "Estado no válido." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("products")
    .update({ status })
    .in("id", cleanIds);

  if (error) {
    return { error: "No se pudo actualizar el estado de los productos." };
  }

  revalidateAdminCatalog();
  return {
    success: `${cleanIds.length} ${
      cleanIds.length === 1 ? "producto actualizado" : "productos actualizados"
    }.`,
  };
}

export async function deleteCategoryAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const categoryId = String(formData.get("categoryId") ?? "").trim();
  if (!categoryId) return { error: "Colección inválida." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId);

  if (error) {
    return { error: "No se pudo eliminar la colección." };
  }

  revalidateAdminCatalog();
  return { success: "Colección eliminada." };
}
