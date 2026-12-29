import snapshot from "@/data/catalog-preview.json";
import type { CategoryRow } from "@/types/database";
import type { PublicProduct } from "./queries";

type PreviewCategory = CategoryRow & { store: "collection" | "store" };

// Copia pública de Shopify del 29/12/2026. No se escribe en Supabase.
// La fecha de la foto solo sirve para ordenar novedades en la demostración.
const capturedAt = "2026-12-29";
const sections = [
  ["labios", "Labios", "collection"],
  ["rostro", "Rostro", "collection"],
  ["ojos", "Ojos", "collection"],
  ["skincare", "Skincare", "collection"],
  ["fragancias", "Fragancias", "collection"],
  ["especiales", "Especiales", "collection"],
  ["accesorios", "Accesorios", "collection"],
  ["sets", "Sets", "collection"],
  ["ropa-y-calzado", "Ropa y calzado", "store"],
  ["juguetes", "Juguetes", "store"],
  ["salud-y-cuidado-personal", "Salud y cuidado personal", "store"],
] as const;

export const previewCategories: PreviewCategory[] = sections.map(([slug, name, store], index) => ({
  id: `preview-${slug}`,
  name,
  slug,
  store,
  description: null,
  is_active: true,
  sort_order: index,
  created_at: capturedAt,
  updated_at: capturedAt,
}));

export const previewProducts: PublicProduct[] = snapshot.map((item) => {
  const category = previewCategories.find((cat) => cat.slug === item.category);
  if (!category) throw new Error(`Categoría desconocida en la vista previa: ${item.category}`);

  const id = `preview-${item.slug}`;
  const image = `/images/catalog/${item.slug}`;
  const options = item.options ?? [{ name: "Estándar", stock: item.stock }];
  return {
    id,
    name: item.name,
    slug: item.slug,
    short_description: item.summary ?? null,
    description: null,
    category_id: category.id,
    category,
    store: category.store,
    collections: item.collections,
    base_price_cents: item.priceCents,
    compare_at_price_cents: item.compareAtCents ?? null,
    status: "active",
    is_featured: item.featured ?? false,
    created_at: item.imageDate ?? capturedAt,
    updated_at: capturedAt,
    snapshot: true,
    imageUrl: item.missingImage ? "/images/catalog/sin-foto.svg" : `${image}.jpg`,
    images: Array.from({ length: item.additionalPhotos ?? 0 }, (_, i) => `${image}-${i + 2}.jpg`),
    optionName: item.optionName,
    variants: options.map((option, i) => ({
      id: `${id}-${i}`,
      product_id: id,
      name: option.name,
      sku: null,
      presentation: null,
      shade_hex: null,
      price_cents: item.priceCents,
      // Cuando Shopify solo indica disponibilidad, limitamos la simulación a una unidad.
      stock_quantity: option.stock ?? 1,
      is_active: true,
      sort_order: i,
      created_at: capturedAt,
      updated_at: capturedAt,
    })),
  };
});
