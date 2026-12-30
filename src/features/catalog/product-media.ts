import preview from "../../data/catalog-preview.json" with { type: "json" };
import mapping from "../../data/variant-groups.json" with { type: "json" };
import type { ProductImageRow } from "@/types/database";

type Photo = Pick<ProductImageRow, "variant_id" | "url" | "is_primary" | "sort_order">;

export const missingPhoto = "/images/catalog/sin-foto.svg";
const variants = new Map(Object.entries(mapping.photos));
const mismatches = new Map(Object.entries(mapping.unrelatedImages));
const bySlug = new Map(preview.filter((item) => !item.missingImage).map((item) => [item.slug, item]));

export function isCatalogImport(url: string) {
  return url.includes("/product-images/catalog/") || url.startsWith("/images/catalog/");
}

function validUrl(value: string) {
  if (value.startsWith("/images/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".supabase.co")
      && url.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

// El editor, el listado y la tienda muestran la misma portada. Nunca se infiere por marca.
export function productMedia(slug: string, photos: Photo[] = []) {
  const ordered = photos.filter((item) => validUrl(item.url))
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
  const own = ordered.filter((item) => !isCatalogImport(item.url));
  const specific = variants.get(slug);
  const mismatch = mismatches.get(slug);
  const imported = mismatch && ordered.some((p) => p.url.endsWith("/" + mismatch))
    ? [] : ordered;
  const source = own.length ? own : specific ? [] : imported;
  const main = source.filter((item) => !item.variant_id);
  const variantImages: Record<string, string> = {};
  for (const row of source) {
    if (row.variant_id) variantImages[row.variant_id] ??= row.url;
  }
  const local = bySlug.get(slug);
  const urls = [...new Set(main.map((item) => item.url))];
  if (!urls.length) {
    if (source.length) urls.push(source[0].url);
    else if (specific) urls.push("/images/shopify/tonos/" + specific);
    else if (local) {
      urls.push("/images/catalog/" + slug + ".jpg");
      for (let i = 0; i < (local.additionalPhotos ?? 0); i++) {
        urls.push(`/images/catalog/${slug}-${i + 2}.jpg`);
      }
    }
  }
  const [imageUrl = missingPhoto, ...images] = urls;
  return { imageUrl, images, variantImages };
}
