/**
 * Sincroniza únicamente fotos identificadas por slug o por variante.
 * node scripts/sync-catalog-images.mjs --dry-run     Vista previa sin escrituras
 * node scripts/sync-catalog-images.mjs               Añade solo fotos nuevas
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

async function readAll(sb, table, columns) {
  const rows = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await sb.from(table).select(columns)
      .order("id").range(from, from + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
    process.exit(1);
  }

  const sb = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const dryRun = process.argv.includes("--dry-run");
  if (process.argv.slice(2).some((arg) => arg !== "--dry-run")) {
    throw new Error("Argumento desconocido. Usa --dry-run para revisar el plan.");
  }
  const read = (file) => JSON.parse(fs.readFileSync(path.resolve("src/data", file), "utf8"));
  const preview = new Map(read("catalog-preview.json").filter((p) => !p.missingImage).map((p) => [p.slug, p]));
  const tones = new Map(Object.entries(read("variant-groups.json").photos));
  const [products, images] = await Promise.all([
    readAll(sb, "products", "id,slug,name"),
    readAll(sb, "product_images", "id,product_id,storage_path,url,is_primary"),
  ]);
  const plan = [];
  for (const product of products) {
    const existing = images.filter((im) => im.product_id === product.id);
    if (existing.some((im) => !im.storage_path.startsWith("catalog/"))) continue;
    const tone = tones.get(product.slug);
    const item = preview.get(product.slug);
    if (!tone && !item) continue;
    const files = tone ? [tone] : Array.from({ length: (item.additionalPhotos ?? 0) + 1 },
      (_, i) => product.slug + (i ? "-" + (i + 1) : "") + ".jpg");
    for (const [position, file] of files.entries()) {
      if (!/^[a-z0-9-]+\.(jpe?g|png|webp)$/i.test(file)) throw new Error("Nombre de foto inválido");
      if (existing.some((im) => im.storage_path.endsWith("/" + file))) continue;
      const local = path.resolve("public/images", tone ? "shopify/tonos" : "catalog", file);
      if (!fs.existsSync(local)) throw new Error("Foto no encontrada: " + file);
      plan.push({
        product, local, position,
        storagePath: "catalog/" + product.id + "/" + file,
        primary: position === 0 && !existing.some((im) => im.is_primary),
      });
    }
  }
  console.log({ simulacion: dryRun, productos: products.length, imagenesNuevas: plan.length });
  if (dryRun) return;
  let inserted = 0;
  for (const { product, local, position, storagePath, primary } of plan) {
    const bucket = sb.storage.from("product-images");
    const type = path.extname(local).toLowerCase();
    const { error } = await bucket.upload(storagePath, fs.readFileSync(local), {
      contentType: type === ".png" ? "image/png" : type === ".webp" ? "image/webp" : "image/jpeg",
      upsert: false,
    });
    if (error) throw new Error("No se pudo subir " + product.slug + ". " + error.message);
    const { data } = bucket.getPublicUrl(storagePath);
    const { error: linkError } = await sb.from("product_images").insert({
      product_id: product.id, storage_path: storagePath, url: data.publicUrl,
      alt_text: product.name, is_primary: primary, sort_order: position,
    });
    if (linkError) {
      await bucket.remove([storagePath]);
      throw new Error("No se pudo vincular " + product.slug + ". " + linkError.message);
    }
    inserted++;
  }
  console.log({ registrosCreados: inserted });
}

main().catch((err) => {
  console.error("Error de sincronización", err.message);
  process.exitCode = 1;
});
