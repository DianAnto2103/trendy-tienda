/**
 * Sube todas las imágenes de public/images/catalog/ al bucket 'product-images'
 * de Supabase Storage y las vincula en la tabla 'product_images' para cada
 * producto compatible que aún no tenga imágenes personalizadas.
 *
 * Uso:
 *   node scripts/sync-catalog-images.mjs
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

const EXPLICIT_SLUG_PREFIX_ALIASES = [
  [/^milk-jelly-tint\b/, "rubor-y-labial-cooling-water-jelly-milk-chill-red"],
  [/^kiko-42\b/, "kiko-milano-gloss-limited-edition-tono-42"],
  [/^kiko-03\b/, "kiko-milano-3d-hydra-lip-oil-03"],
  [/^kiko-\d+\b/, "kiko-milano-3d-hydra-lipgloss"],
  [/^touchland-spray\b/, "touchland-the-all-star-set"],
  [/^elf-concealer\b/, "elf-camo-concealer"],
  [/^rare-beauty-blush\b/, "rare-beauty-soft-pinch-blush"],
];

function findPreviewPhoto(productSlug, previewPhotos, bySlug) {
  if (!productSlug) return null;
  const slug = productSlug.toLowerCase().trim();
  if (!slug) return null;

  const exact = bySlug.get(slug);
  if (exact) return exact;

  for (const [pattern, targetSlug] of EXPLICIT_SLUG_PREFIX_ALIASES) {
    if (pattern.test(slug)) {
      const aliased = bySlug.get(targetSlug);
      if (aliased) return aliased;
    }
  }

  let bestPrefix = null;
  for (const entry of previewPhotos) {
    if (slug.startsWith(`${entry.slug}-`) || entry.slug.startsWith(`${slug}-`)) {
      if (!bestPrefix || entry.slug.length > bestPrefix.slug.length) {
        bestPrefix = entry;
      }
    }
  }
  if (bestPrefix) return bestPrefix;

  const slugTokens = slug.split("-").filter((t) => t.length > 1);
  if (slugTokens.length >= 2) {
    let bestTokenMatch = null;
    let bestScore = 0;
    for (const entry of previewPhotos) {
      if (entry.tokens[0] !== slugTokens[0]) continue;
      const shared = entry.tokens.filter((t) => slugTokens.includes(t)).length;
      if (shared >= 2 && shared > bestScore) {
        bestScore = shared;
        bestTokenMatch = entry;
      }
    }
    if (bestTokenMatch) return bestTokenMatch;
  }

  return null;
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

  const catalogDir = path.resolve(process.cwd(), "public/images/catalog");
  const files = fs
    .readdirSync(catalogDir)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f));

  console.log(`Encontradas ${files.length} imágenes en public/images/catalog/`);

  // 1. Subir todos los archivos al bucket product-images
  const urlByFilename = new Map();
  let uploadedCount = 0;

  for (const filename of files) {
    const filePath = path.join(catalogDir, filename);
    const buffer = fs.readFileSync(filePath);
    const storagePath = `catalog/${filename}`;
    const ext = path.extname(filename).toLowerCase();
    const contentType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";

    const { error } = await sb.storage
      .from("product-images")
      .upload(storagePath, buffer, { contentType, upsert: true });

    if (error) {
      console.error(`Error subiendo ${filename}:`, error.message);
      continue;
    }

    const { data: pub } = sb.storage
      .from("product-images")
      .getPublicUrl(storagePath);

    urlByFilename.set(filename, { storagePath, publicUrl: pub.publicUrl });
    uploadedCount += 1;
  }

  console.log(`Subidas a Storage: ${uploadedCount}/${files.length} imágenes.`);

  // 2. Cargar índice de catalog-preview.json
  const previewRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "src/data/catalog-preview.json"),
      "utf8"
    )
  );
  const previewPhotos = previewRaw
    .filter((item) => !item.missingImage)
    .map((item) => ({
      slug: item.slug.toLowerCase(),
      additionalPhotos: item.additionalPhotos ?? 0,
      tokens: item.slug
        .toLowerCase()
        .split("-")
        .filter((t) => t.length > 1),
    }));
  const bySlug = new Map(previewPhotos.map((e) => [e.slug, e]));

  // 3. Leer productos y registros existentes en product_images
  const { data: products, error: prodErr } = await sb
    .from("products")
    .select("id, slug, name");
  if (prodErr) throw prodErr;

  const { data: existingImgs, error: imgErr } = await sb
    .from("product_images")
    .select("product_id, storage_path");
  if (imgErr) throw imgErr;

  const productsWithManualImages = new Set(
    (existingImgs ?? [])
      .filter((img) => !img.storage_path.startsWith("catalog/"))
      .map((img) => img.product_id)
  );
  const existingKeys = new Set(
    (existingImgs ?? []).map((img) => `${img.product_id}::${img.storage_path}`)
  );

  // Nota: storage_path tiene restricción UNIQUE en product_images, así que si dos
  // productos comparten una misma foto base de catalog/, usamos un storage_path
  // único lógico o verificamos si ya fue usada. Como storage_path es UNIQUE en DB,
  // vinculamos por producto usando `catalog/<slug>/<filename>` si hace falta o
  // copiamos/registramos solo si no existe.
  const rowsToInsert = [];
  let matchedProducts = 0;

  for (const product of products ?? []) {
    if (productsWithManualImages.has(product.id)) continue;

    const match = findPreviewPhoto(product.slug, previewPhotos, bySlug);
    if (!match) continue;

    matchedProducts += 1;
    const filenames = [`${match.slug}.jpg`];
    for (let i = 0; i < match.additionalPhotos; i += 1) {
      filenames.push(`${match.slug}-${i + 2}.jpg`);
    }

    for (let idx = 0; idx < filenames.length; idx += 1) {
      const fname = filenames[idx];
      const info = urlByFilename.get(fname);
      if (!info) continue;

      // Para cumplir la restricción UNIQUE(storage_path) cuando varios tonos/productos
      // comparten la misma foto base, guardamos la ruta única por producto
      // manteniendo la misma URL pública real de Storage.
      const uniqueRecordPath = `catalog/${product.id}/${fname}`;
      const key = `${product.id}::${uniqueRecordPath}`;
      if (existingKeys.has(key)) continue;

      rowsToInsert.push({
        product_id: product.id,
        storage_path: uniqueRecordPath,
        url: info.publicUrl,
        alt_text: product.name,
        is_primary: idx === 0,
        sort_order: idx,
      });
    }
  }

  let insertedRows = 0;
  for (let i = 0; i < rowsToInsert.length; i += 100) {
    const batch = rowsToInsert.slice(i, i + 100);
    const { error: insErr } = await sb.from("product_images").insert(batch);
    if (insErr) {
      console.error("Error insertando lote en product_images:", insErr.message);
      continue;
    }
    insertedRows += batch.length;
  }

  console.log({
    imagenesEnStorage: uploadedCount,
    productosConMatch: matchedProducts,
    registrosCreadosEnProductImages: insertedRows,
  });
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
