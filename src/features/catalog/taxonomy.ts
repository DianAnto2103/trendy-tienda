export type Store = "collection" | "store";

export const storefrontCategories = [
  { slug: "labios", name: "Labios", store: "collection", image: "shopify/labios" },
  { slug: "rostro", name: "Rostro", store: "collection", image: "shopify/rostro" },
  { slug: "ojos", name: "Ojos", store: "collection", image: "shopify/secciones/ojos" },
  { slug: "skincare", name: "Skincare", store: "collection", image: "shopify/secciones/skincare" },
  { slug: "fragancias", name: "Fragancias", store: "collection", image: "shopify/fragancias" },
  { slug: "especiales", name: "Especiales", store: "collection", image: "shopify/secciones/especiales" },
  { slug: "baby-kids", name: "Baby Kids", store: "store", image: "shopify/secciones/baby-kids" },
  { slug: "salud-y-cuidado-personal", name: "Salud y cuidado personal", store: "store", image: "shopify/secciones/salud" },
  { slug: "juguetes", name: "Juguetes", store: "store", image: "shopify/secciones/juguetes" },
  { slug: "ropa-y-calzado", name: "Ropa y calzado", store: "store", image: "shopify/secciones/ropa" },
] as const;

// Shopify también tiene artículos de Store que no figuran en ninguna subcategoría.
export const storeCatalog = "catalogo-trendy-store";

export function storeFor(slug?: string): Store {
  if (slug === storeCatalog) return "store";
  return storefrontCategories.find((c) => c.slug === slug)?.store ?? "collection";
}

export function merchandising(attributes: unknown) {
  const fields = attributes && typeof attributes === "object" && !Array.isArray(attributes)
    ? attributes as Record<string, unknown> : {};
  const collections = Array.isArray(fields.collections)
    ? fields.collections.filter((value): value is string => typeof value === "string") : [];
  const priceGroup = typeof fields.price_group === "string" ? fields.price_group : undefined;
  const shopifyOrder = typeof fields.shopify_order === "number" ? fields.shopify_order : undefined;
  return { collections, priceGroup, shopifyOrder };
}

type Classified = {
  slug?: string;
  store?: Store;
  category?: { slug: string } | null;
  collections?: string[];
  priceGroup?: string;
  compare_at_price_cents: number | null;
};

export function inCategory(product: Classified, category: string) {
  // Selección editorial en la tienda pública hasta que exista la categoría en Supabase.
  if (category === "baby-kids" && product.store === "store" &&
      product.slug === "off-repelente-para-la-piel-de-ninos-en-spray-118-ml") return true;
  if (category === storeCatalog) return product.store === "store";
  if (category === "catalogo-trendy-collections") return product.store === "collection";
  return product.category?.slug === category || product.priceGroup === category ||
    (category === "especiales" && !!product.collections?.includes(category));
}

export function inCollection(product: Classified, slug: string, price: number) {
  const reference = product.compare_at_price_cents;
  if (slug === "sale") return !!reference && price < reference;
  if (slug === "50-off") return !!reference && price * 2 === reference;
  return product.category?.slug === slug || !!product.collections?.includes(slug);
}
