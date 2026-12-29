import type { ProductWithVariants } from "@/features/admin/queries";
import type { ProductRow, ProductVariantRow } from "@/types/database";

// Leave room for multipart headers under Next.js's default 1 MB request limit.
export const MAX_CSV_BYTES = 950 * 1024;
export const MAX_CSV_ROWS = 500;
export class ProductCsvError extends Error {}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type CsvProduct = Pick<ProductRow, "name" | "slug"> &
  Partial<Omit<ProductRow, "created_at" | "updated_at">> & {
    category_name?: string;
    category_slug?: string;
  };
type CsvVariant = Partial<Omit<ProductVariantRow, "product_id" | "created_at" | "updated_at">>;
type CsvGroup = { line: number; product: CsvProduct; variants: CsvVariant[] };

function money(cents?: number | null) {
  return cents == null ? "" : (cents / 100).toFixed(2);
}

export function exportProductCsv(products: ProductWithVariants[]): string {
  const lines = [
    "producto_id,slug,nombre,categoria_id,categoria,precio_base,precio_comparacion,estado,destacado,descripcion_corta,descripcion_larga,variante_id,variante,sku,precio_variante,stock,color_hex,presentacion,activa,orden",
  ];
  for (const p of products) {
    // An empty variant row represents the product alone, never a fabricated SKU.
    for (const v of p.variants.length ? p.variants : [undefined]) {
      const fields = [
        p.id, p.slug, p.name, p.category_id, p.category_name, money(p.base_price_cents),
        money(p.compare_at_price_cents), p.status, p.is_featured, p.short_description,
        p.description, v?.id, v?.name, v?.sku, money(v?.price_cents), v?.stock_quantity,
        v?.shade_hex, v?.presentation, v?.is_active, v?.sort_order,
      ];
      lines.push(fields.map((f) => `"${String(f ?? "").replace(/"/g, '""')}"`).join(","));
    }
  }
  return "\uFEFF" + lines.join("\r\n");
}

// Keep quoted line breaks and double quotes in descriptions and product names.
function readRows(raw: string) {
  const text = raw.replace(/^\uFEFF/, "").trimStart();
  const header = text.split(/\r?\n/, 1)[0];
  const delimiter = header.split(";").length > header.split(",").length ? ";" : ",";
  const rows: { line: number; values: string[] }[] = [];
  let line = 1;
  let startLine = 1;
  let values: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;

  for (let i = 0; i <= text.length; i++) {
    const char = text[i] ?? "\n";
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        field += char;
        if (char === "\n") line++;
      }
    } else if (char === delimiter || char === "\r" || char === "\n") {
      values.push(closed ? field : field.trim());
      closed = false;
      field = "";
      if (char === delimiter) continue;
      if (char === "\r" && text[i + 1] === "\n") i++;
      if (values.some(Boolean)) rows.push({ line: startLine, values });
      if (rows.length > MAX_CSV_ROWS + 1) {
        throw new ProductCsvError(`Máximo ${MAX_CSV_ROWS} filas. Divide el archivo por producto.`);
      }
      values = [];
      startLine = ++line;
    } else if (char === '"' && !field && !closed) {
      quoted = true;
    } else if (char === '"' || closed) {
      throw new ProductCsvError(`Fila ${line}. Revisa las comillas del campo.`);
    } else {
      field += char;
    }
  }
  if (quoted) throw new ProductCsvError(`Fila ${startLine}. Faltan comillas de cierre.`);
  return rows;
}

// Accept the original template and seven-column exports. Legacy PRECIO (S/)
// is the effective price of the variant, not necessarily the base price.
const aliases: Record<string, string> = {
  name: "nombre", producto: "nombre", category: "categoria", precio: "precio_base",
  price: "precio_base", "precio_(s/)": "precio_efectivo", status: "estado",
  is_featured: "destacado", short_description: "descripcion_corta",
  descripcion: "descripcion_corta", variant_name: "variante", tono: "variante",
  shade_hex: "color_hex", color: "color_hex", stock_quantity: "stock", cantidad: "stock",
};

function normalizeHeader(value: string) {
  const key = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/\s+/g, "_");
  return Object.hasOwn(aliases, key) ? aliases[key] : key;
}

function parseRow(line: number, row: Record<string, string>) {
  function invalid(field: string): never {
    throw new ProductCsvError(`Fila ${line}. Revisa el campo ${field}.`);
  }

  function uuid(key: string) {
    const value = row[key].toLowerCase();
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(value)) invalid(key);
    return value;
  }

  function flag(key: string) {
    const value = row[key].toLowerCase();
    if (["1", "true", "si", "sí", "yes"].includes(value)) return true;
    if (["0", "false", "no"].includes(value)) return false;
    return invalid(key);
  }

  function numeric(key: string, price = false) {
    const value = row[key].replace(",", ".");
    const pattern = price ? /^\d+(?:\.\d{1,2})?$/ : key === "orden" ? /^-?\d+$/ : /^\d+$/;
    if (!pattern.test(value)) invalid(key);
    const result = Math.round(Number(value) * (price ? 100 : 1));
    if (result < -2147483648 || result > 2147483647) invalid(key);
    return result;
  }

  const name = row.nombre?.trim();
  if (!name || name.length < 2) invalid("nombre");
  const slug = row.slug || slugify(name);
  if (!slug || slug !== slugify(slug)) invalid("slug");
  const product: CsvProduct = { name, slug };
  if (row.producto_id) product.id = uuid("producto_id");
  if (row.categoria_id) {
    product.category_id = uuid("categoria_id");
  } else if (row.categoria) {
    product.category_name = row.categoria;
    product.category_slug = slugify(row.categoria);
    if (!product.category_slug) invalid("categoria");
  }

  if (row.precio_efectivo && (row.precio_base || row.precio_variante)) invalid("precio");
  if (row.precio_base) product.base_price_cents = numeric("precio_base", true);
  else if (!row.precio_efectivo) invalid("precio_base");
  if (row.precio_comparacion) product.compare_at_price_cents = numeric("precio_comparacion", true);
  if (row.estado) {
    const status = row.estado.toLowerCase();
    if (status !== "active" && status !== "archived" && status !== "draft") invalid("estado");
    product.status = status;
  }
  if (row.destacado) product.is_featured = flag("destacado");
  if (row.descripcion_corta) product.short_description = row.descripcion_corta;
  if (row.descripcion_larga) product.description = row.descripcion_larga;

  if (product.id && !row.variante && !row.variante_id && !row.sku && !row.stock &&
      !row.precio_variante && !row.precio_efectivo && !row.color_hex &&
      !row.presentacion && !row.activa && !row.orden) {
    return { product, variant: null };
  }

  const variant: CsvVariant = {};
  if (row.variante_id) variant.id = uuid("variante_id");
  if (row.sku) variant.sku = row.sku;
  if (row.variante?.trim()) variant.name = row.variante.trim();
  else if (!variant.id && !variant.sku) variant.name = "Estándar";
  if (row.color_hex) {
    if (!/^#[0-9a-f]{6}$/i.test(row.color_hex)) invalid("color_hex");
    variant.shade_hex = row.color_hex;
  }
  if (row.stock) variant.stock_quantity = numeric("stock");
  if (row.precio_variante) variant.price_cents = numeric("precio_variante", true);
  if (row.precio_efectivo) variant.price_cents = numeric("precio_efectivo", true);
  if (row.presentacion) variant.presentation = row.presentacion;
  if (row.activa) variant.is_active = flag("activa");
  if (row.orden) variant.sort_order = numeric("orden");
  return { product, variant };
}

export function parseProductCsv(text: string): CsvGroup[] {
  const [header, ...rows] = readRows(text);
  if (!header || !rows.length) throw new ProductCsvError("El CSV no contiene productos.");
  const keys = header.values.map(normalizeHeader);
  if (!keys.includes("nombre") || keys.includes("") || new Set(keys).size !== keys.length) {
    throw new ProductCsvError("Revisa el encabezado. Indica nombre y evita columnas vacías o duplicadas.");
  }
  const groups = new Map<string, CsvGroup>();
  const productIds = new Map<string, string>();
  const variantIds = new Set<string>();
  const skus = new Set<string>();

  for (const { line, values } of rows) {
    if (keys.length !== values.length) {
      throw new ProductCsvError(`Fila ${line}. La cantidad de columnas no coincide con el encabezado.`);
    }
    const row = Object.fromEntries(keys.map((key, i) => [key, values[i]]));
    if (!row.nombre && row.categoria?.toUpperCase() === "TOTAL") continue;
    const { product, variant } = parseRow(line, row);
    const group = groups.get(product.slug);
    if (product.id && productIds.has(product.id) && productIds.get(product.id) !== product.slug) {
      throw new ProductCsvError(`Fila ${line}. Un mismo producto tiene varios slugs.`);
    }
    if (product.id) productIds.set(product.id, product.slug);
    if (group && (JSON.stringify(group.product) !== JSON.stringify(product) ||
        !variant || !group.variants.length)) {
      throw new ProductCsvError(`Fila ${line}. Los datos del producto difieren de la fila ${group.line}.`);
    }
    const entry: CsvGroup = group ?? { line, product, variants: [] };
    if (variant) {
      if ((variant.id && variantIds.has(variant.id)) ||
          (variant.sku && skus.has(variant.sku)) ||
          entry.variants.some((v) => v.name && v.name === variant.name &&
            !(v.id && variant.id) && !(v.sku && variant.sku))) {
        throw new ProductCsvError(`Fila ${line}. El SKU o la variante se repite.`);
      }
      if (variant.sku) skus.add(variant.sku);
      if (variant.id) variantIds.add(variant.id);
      entry.variants.push(variant);
    }
    groups.set(product.slug, entry);
  }
  if (!groups.size) throw new ProductCsvError("El CSV no contiene productos.");
  return Array.from(groups.values());
}
