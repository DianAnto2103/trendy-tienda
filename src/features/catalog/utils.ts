import catalogPreview from "@/data/catalog-preview.json";
import type { ProductVariantRow } from "@/types/database";

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  labios: "/images/categories/labios.jpg",
  rostro: "/images/categories/rostro.jpg",
  ojos: "/images/categories/ojos.jpg",
  sets: "/images/categories/sets.jpg",
  accesorios: "/images/categories/accesorios.jpg",
  cuidado: "/images/categories/cuidado.jpg",
  skincare: "/images/categories/cuidado.jpg",
};

const DEFAULT_PRODUCT_IMAGE = "/images/campaigns/beauty-essentials.jpg";

interface PreviewPhotoEntry {
  slug: string;
  additionalPhotos: number;
  tokens: string[];
}

const PREVIEW_PHOTOS: PreviewPhotoEntry[] = catalogPreview
  .filter((item) => !item.missingImage)
  .map((item) => ({
    slug: item.slug.toLowerCase(),
    additionalPhotos: item.additionalPhotos ?? 0,
    tokens: item.slug
      .toLowerCase()
      .split("-")
      .filter((t) => t.length > 1),
  }));

const PREVIEW_BY_SLUG = new Map(PREVIEW_PHOTOS.map((entry) => [entry.slug, entry]));

const EXPLICIT_SLUG_PREFIX_ALIASES: Array<[RegExp, string]> = [
  [/^milk-jelly-tint\b/, "rubor-y-labial-cooling-water-jelly-milk-chill-red"],
  [/^kiko-42\b/, "kiko-milano-gloss-limited-edition-tono-42"],
  [/^kiko-03\b/, "kiko-milano-3d-hydra-lip-oil-03"],
  [/^kiko-\d+\b/, "kiko-milano-3d-hydra-lipgloss"],
  [/^touchland-spray\b/, "touchland-the-all-star-set"],
  [/^elf-concealer\b/, "elf-camo-concealer"],
  [/^rare-beauty-blush\b/, "rare-beauty-soft-pinch-blush"],
];

function findPreviewPhoto(productSlug?: string | null): PreviewPhotoEntry | null {
  if (!productSlug) return null;
  const slug = productSlug.toLowerCase().trim();
  if (!slug) return null;

  // 1. Coincidencia exacta
  const exact = PREVIEW_BY_SLUG.get(slug);
  if (exact) return exact;

  // 2. Alias explícitos de inventario
  for (const [pattern, targetSlug] of EXPLICIT_SLUG_PREFIX_ALIASES) {
    if (pattern.test(slug)) {
      const aliased = PREVIEW_BY_SLUG.get(targetSlug);
      if (aliased) return aliased;
    }
  }

  // 3. Coincidencia por prefijo (ej. elf-glow-reviver-lip-oil-jam-session -> elf-glow-reviver-lip-oil)
  let bestPrefix: PreviewPhotoEntry | null = null;
  for (const entry of PREVIEW_PHOTOS) {
    if (slug.startsWith(`${entry.slug}-`) || entry.slug.startsWith(`${slug}-`)) {
      if (!bestPrefix || entry.slug.length > bestPrefix.slug.length) {
        bestPrefix = entry;
      }
    }
  }
  if (bestPrefix) return bestPrefix;

  // 4. Coincidencia por marca (primer token) + al menos 1 palabra clave adicional compartida
  const slugTokens = slug.split("-").filter((t) => t.length > 1);
  if (slugTokens.length >= 2) {
    let bestTokenMatch: PreviewPhotoEntry | null = null;
    let bestScore = 0;

    for (const entry of PREVIEW_PHOTOS) {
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

function inferCategoryFallbackFromSlug(productSlug?: string | null): string | null {
  if (!productSlug) return null;
  const s = productSlug.toLowerCase();
  if (/\b(lip|gloss|balm|labial|tint|liner)\b/.test(s)) return CATEGORY_FALLBACK_IMAGES.labios;
  if (/\b(blush|rubor|powder|concealer|foundation|base|bronzer|highlighter|primer)\b/.test(s)) {
    return CATEGORY_FALLBACK_IMAGES.rostro;
  }
  if (/\b(mascara|brow|eyeshadow|eyelash|eye|ojos|pestanas)\b/.test(s)) {
    return CATEGORY_FALLBACK_IMAGES.ojos;
  }
  if (/\b(set|kit|trio|duo|collection|adviento)\b/.test(s)) return CATEGORY_FALLBACK_IMAGES.sets;
  if (/\b(sponge|brush|puff|brocha|curler)\b/.test(s)) return CATEGORY_FALLBACK_IMAGES.accesorios;
  if (/\b(serum|mist|spray|milk|essence|cream|crema|cuidado)\b/.test(s)) {
    return CATEGORY_FALLBACK_IMAGES.cuidado;
  }
  return null;
}

export function resolveProductMedia(
  productSlug?: string | null,
  categorySlug?: string | null
): { imageUrl: string; images: string[] } {
  const match = findPreviewPhoto(productSlug);
  if (match) {
    const base = `/images/catalog/${match.slug}`;
    return {
      imageUrl: `${base}.jpg`,
      images: Array.from(
        { length: match.additionalPhotos },
        (_, i) => `${base}-${i + 2}.jpg`
      ),
    };
  }

  const byCategory = categorySlug
    ? CATEGORY_FALLBACK_IMAGES[categorySlug.toLowerCase()]
    : undefined;
  if (byCategory) {
    return { imageUrl: byCategory, images: [] };
  }

  const inferred = inferCategoryFallbackFromSlug(productSlug);
  return {
    imageUrl: inferred ?? DEFAULT_PRODUCT_IMAGE,
    images: [],
  };
}

export function resolveProductImage(
  categorySlug?: string | null,
  productSlug?: string | null
): string {
  return resolveProductMedia(productSlug, categorySlug).imageUrl;
}

export function formatPen(cents: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
  }).format(cents / 100);
}

export function defaultVariant(variants: ProductVariantRow[]) {
  return variants.find((v) => v.stock_quantity > 0) ?? variants[0] ?? null;
}

export function productHref(slug: string, variantId?: string) {
  const path = `/producto/${encodeURIComponent(slug)}`;
  return variantId ? `${path}?variante=${encodeURIComponent(variantId)}` : path;
}
