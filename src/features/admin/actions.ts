"use server";

import { redirect } from "next/navigation";
import {
  MAX_CSV_BYTES,
  parseProductCsv,
  ProductCsvError,
  slugify,
} from "@/features/admin/product-csv";
import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/features/auth/guards";
import { ATTRIBUTE_KEYS, hasAttributes, parseAttributesFromForm } from "@/features/catalog/attributes";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  OrderStatus,
  PaymentStatus,
  ProductAttributes,
  ProductStatus,
} from "@/types/database";

export interface AdminActionState {
  error?: string;
  success?: string;
}

// Guarda las características de maquillaje en un paso aparte para no depender
// de la función SQL save_catalog_product. Devuelve un mensaje si falla.
async function saveProductAttributes(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  productId: string,
  attributes: ProductAttributes
): Promise<string | null> {
  // La columna también guarda colecciones y orden del catálogo: se conservan.
  const current = await supabase.from("products").select("attributes").eq("id", productId).maybeSingle();
  let error = current.error;
  if (!error) {
    const kept = Object.fromEntries(
      Object.entries(current.data?.attributes ?? {}).filter(([key]) => !ATTRIBUTE_KEYS.includes(key))
    );
    ({ error } = await supabase
      .from("products")
      .update({ attributes: { ...kept, ...attributes } })
      .eq("id", productId));
  }
  if (!error) return null;
  if (error.code === "PGRST204" || error.code === "42703") {
    return "El producto se guardó, pero faltan las características: ejecuta la migración 202612290006_product_attributes.sql en Supabase.";
  }
  return "El producto se guardó, pero no se pudieron guardar sus características.";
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

function catalogWriteError(error: { code: string; message: string }): string {
  if (error.code === "PGRST202" || error.code === "42883") {
    return "Falta aplicar la migración 202612290004 del catálogo en Supabase.";
  }
  if (error.code === "23505" || error.message === "sku_conflict") {
    return "El SKU o el identificador del producto ya está en uso. Revisa los datos.";
  }
  if (["product_mismatch", "variant_mismatch", "ambiguous_variant", "ambiguous_category"].includes(error.message)) {
    return "No se pudo identificar el producto, la colección o el tono de forma inequívoca. Exporta el catálogo actualizado.";
  }
  return "No se pudo confirmar el guardado. Revisa el catálogo antes de reintentar.";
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
  revalidatePath("/producto/[slug]", "page");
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
  const initialStock = parseNonNegativeInt(formData.get("stock"));
  if (initialStock === null) {
    return { error: "El stock debe ser un entero mayor o igual a 0." };
  }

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

  const { data: createdId, error } = await supabase.rpc("save_catalog_product", {
    p_create_only: true,
    p_product: {
      name,
      slug,
      category_id: categoryId || null,
      short_description: shortDescription || null,
      description: description || null,
      base_price_cents: priceCents,
      compare_at_price_cents: compareAtCents,
      status,
      is_featured: isFeatured,
    },
    p_variants: [{
      name: initialVariantName,
      sku: initialSku,
      shade_hex: initialShadeHex,
      stock_quantity: initialStock,
    }],
  });
  if (error) return { error: catalogWriteError(error) };

  const newAttributes = parseAttributesFromForm(formData);
  if (createdId && hasAttributes(newAttributes)) {
    const attributesError = await saveProductAttributes(supabase, createdId, newAttributes);
    if (attributesError) {
      revalidateAdminCatalog();
      return { error: attributesError };
    }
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
    .eq("id", productId)
    .select("id")
    .single();

  if (error) {
    return { error: "No se pudo actualizar el producto." };
  }

  // Si el producto nunca tuvo características y siguen vacías, no hay nada que guardar.
  const attributes = parseAttributesFromForm(formData);
  if (hasAttributes(attributes) || formData.get("hadAttributes") === "1") {
    const attributesError = await saveProductAttributes(supabase, productId, attributes);
    if (attributesError) {
      revalidateAdminCatalog();
      return { error: attributesError };
    }
  }

  revalidateAdminCatalog();
  revalidatePath("/producto/[slug]", "page");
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
    .eq("id", productId)
    .select("id")
    .single();

  if (error) {
    return { error: "No se pudo eliminar el producto." };
  }

  revalidateAdminCatalog();
  redirect("/admin/productos");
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
  const active = formData.get("isActive");
  if (active !== null && active !== "true" && active !== "false") {
    return { error: "Estado de variante inválido." };
  }
  if (formData.get("price") && priceCents === null) {
    return { error: "Revisa el precio de la variante." };
  }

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
      ...(formData.has("price") ? { price_cents: priceCents } : {}),
      ...(active !== null ? { is_active: active === "true" } : {}),
    })
    .eq("id", variantId)
    .select("id")
    .single();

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
    .eq("id", variantId)
    .select("id")
    .single();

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
    .eq("id", orderId)
    .select("id")
    .single();

  if (error) {
    return { error: "No se pudo actualizar el pedido." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/clientes");
  revalidatePath("/cuenta");
  return { success: "Estado del pedido actualizado." };
}

export async function importProductsCsvAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const file = formData.get("file");
  if (!(file instanceof File) || !file.size || !file.name.toLowerCase().endsWith(".csv")) {
    return { error: "Selecciona un archivo .csv válido." };
  }
  if (file.size > MAX_CSV_BYTES) {
    return { error: "El CSV supera los 950 KB. Divide el archivo por producto." };
  }

  // Validate the whole file before the first write. A transaction covers the
  // product and all of its variants, not other products in this batch.
  let groups: ReturnType<typeof parseProductCsv>;
  try {
    groups = parseProductCsv(new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()));
  } catch (error) {
    return {
      error: error instanceof ProductCsvError
        ? error.message
        : "No se pudo leer el archivo. Guarda el CSV en UTF-8 e inténtalo de nuevo.",
    };
  }

  const supabase = await createSupabaseServerClient();
  let saved = 0;
  for (const { line, product, variants } of groups) {
    const { error } = await supabase.rpc("save_catalog_product", {
      p_product: product,
      p_variants: variants,
      p_create_only: false,
    });
    if (error) {
      if (saved) revalidateAdminCatalog();
      return {
        error: `Importación detenida en la fila ${line}. ${catalogWriteError(error)} Productos guardados antes de esta fila: ${saved}.`,
      };
    }
    saved++;
  }
  revalidateAdminCatalog();
  return { success: `Importación completada. Productos guardados: ${saved}.` };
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
    .eq("id", categoryId)
    .select("id")
    .single();

  if (error) {
    return { error: "No se pudo eliminar la colección." };
  }

  revalidateAdminCatalog();
  return { success: "Colección eliminada." };
}

const PRODUCT_IMAGES_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function uploadProductImageAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const productId = String(formData.get("productId") ?? "").trim();
  const altText = String(formData.get("altText") ?? "").trim();
  const file = formData.get("file");

  if (!productId) {
    return { error: "Identificador de producto inválido." };
  }

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona una imagen válida (JPG, PNG o WEBP)." };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "La imagen no debe superar los 5 MB." };
  }

  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) {
    return { error: "Formato no permitido. Usa JPG, PNG o WEBP." };
  }

  const safeBase = file.name
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "foto";

  const storagePath = `products/${productId}/${Date.now()}-${safeBase}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const adminClient = createSupabaseAdminClient();

  const { error: uploadError } = await adminClient.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      error: `No se pudo subir la imagen a Storage: ${uploadError.message}`,
    };
  }

  const {
    data: { publicUrl },
  } = adminClient.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(storagePath);

  const { count: existingCount, error: countError } = await adminClient
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);

  if (countError) {
    await adminClient.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
    return {
      error:
        "Falta ejecutar la migración SQL 202612290005_product_images_storage.sql en Supabase.",
    };
  }

  const isPrimary = (existingCount ?? 0) === 0;
  const { error: insertError } = await adminClient
    .from("product_images")
    .insert({
      product_id: productId,
      storage_path: storagePath,
      url: publicUrl,
      alt_text: altText,
      is_primary: isPrimary,
      sort_order: existingCount ?? 0,
    });

  if (insertError) {
    await adminClient.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
    return { error: "No se pudo registrar la imagen en la base de datos." };
  }

  revalidateAdminCatalog();
  revalidatePath(`/admin/productos/${productId}`);
  return { success: "Imagen subida correctamente." };
}

export async function setPrimaryProductImageAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const productId = String(formData.get("productId") ?? "").trim();
  const imageId = String(formData.get("imageId") ?? "").trim();

  if (!productId || !imageId) {
    return { error: "Imagen inválida." };
  }

  const supabase = await createSupabaseServerClient();
  // Conservar la portada previa si la foto solicitada ya no existe.
  const { data: selected, error: setErr } = await supabase
    .from("product_images")
    .update({ is_primary: true })
    .eq("id", imageId)
    .eq("product_id", productId)
    .select("id")
    .maybeSingle();
  if (setErr || !selected) return { error: "No se pudo marcar la imagen como principal." };

  const { error: resetErr } = await supabase
    .from("product_images")
    .update({ is_primary: false })
    .eq("product_id", productId)
    .neq("id", imageId)
    .eq("is_primary", true);
  if (resetErr) return { error: "No se pudo desmarcar la portada anterior." };

  revalidateAdminCatalog();
  revalidatePath(`/admin/productos/${productId}`);
  return { success: "Imagen principal actualizada." };
}

export async function deleteProductImageAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const auth = await verifyAdminAction();
  if (!auth.ok) return { error: auth.error };

  const productId = String(formData.get("productId") ?? "").trim();
  const imageId = String(formData.get("imageId") ?? "").trim();

  if (!productId || !imageId) {
    return { error: "Imagen inválida." };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: row, error: findErr } = await adminClient
    .from("product_images")
    .select("id, storage_path, is_primary")
    .eq("id", imageId)
    .eq("product_id", productId)
    .maybeSingle();

  if (findErr || !row) {
    return { error: "No se encontró la imagen." };
  }

  // Eliminar la referencia solo si sigue perteneciendo al producto seleccionado.
  const { error: delErr, data: deleted } = await adminClient
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .eq("product_id", productId)
    .select("id")
    .maybeSingle();

  if (delErr || !deleted) {
    return { error: "No se pudo eliminar la imagen." };
  }

  // Las rutas lógicas del importador antiguo pueden apuntar a imágenes compartidas.
  const ownPath = row.storage_path.startsWith(`products/${productId}/`) ||
    row.storage_path.startsWith(`catalog/${productId}/`);
  const storageResult = ownPath
    ? await adminClient.storage.from(PRODUCT_IMAGES_BUCKET).remove([row.storage_path])
    : null;

  if (row.is_primary) {
    const { data: nextImg } = await adminClient
      .from("product_images")
      .select("id")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextImg) {
      await adminClient
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", nextImg.id);
    }
  }

  revalidateAdminCatalog();
  revalidatePath(`/admin/productos/${productId}`);
  if (storageResult?.error) return { error: "Imagen desvinculada. No se pudo retirar el archivo de Storage." };
  return { success: "Imagen eliminada." };
}
