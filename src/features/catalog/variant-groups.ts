import data from "../../data/variant-groups.json" with { type: "json" };
import type { ProductVariantRow } from "@/types/database";
import type { PublicProduct } from "./queries";

type Member = { slug: string; tone: string; size?: string };
type Group = { slug: string; name: string; option: string; items: Member[] };
type Entry = { group: Group; member: Member; position: number };

export type CatalogVariant = ProductVariantRow & {
  tone?: string;
  size?: string;
  reference?: number | null;
  gallery?: string[];
  lots?: (ProductVariantRow & { slug: string })[];
};

const bySlug = new Map<string, Entry>();
for (const group of data.groups) {
  group.items.forEach((member, position) => bySlug.set(member.slug, { group, member, position }));
}
const photos = new Map(Object.entries(data.photos));
const unrelated = new Map(Object.entries(data.unrelatedImages));
const missingPhoto = "/images/catalog/sin-foto.svg";

function optionName(member: Member) {
  return [member.size, member.tone].filter(Boolean).join(" / ");
}

export function displayNames(slug: string, variant: string) {
  const entry = bySlug.get(slug);
  if (!entry || variant !== "Estándar") return null;
  return { productName: entry.group.name, variantName: optionName(entry.member) };
}

// Las fotos propias de Supabase tienen prioridad sobre la antigua importación genérica.
export function withVariantPhoto(product: PublicProduct): PublicProduct {
  const { imageUrl, slug } = product;
  if (product.snapshot || (!imageUrl.includes("/product-images/catalog/") && imageUrl !== missingPhoto)) return product;
  const photo = photos.get(slug);
  const incorrect = unrelated.get(slug);
  if (!photo && !(incorrect && imageUrl.endsWith("/" + incorrect))) return product;
  return { ...product, imageUrl: photo ? "/images/shopify/tonos/" + photo : missingPhoto, images: [] };
}

type Item = Entry & { product: PublicProduct };

function combine(items: Item[]): PublicProduct {
  items.sort((a, b) => a.position - b.position);
  const { group } = items[0];
  const primary = items.find(({ product }) => product.slug === group.slug)?.product ?? items[0].product;
  const variants: CatalogVariant[] = [];
  const variantImages: Record<string, string> = {};

  for (const { product, member } of items) {
    const row = product.variants[0];
    const price = row.price_cents ?? product.base_price_cents;
    const name = optionName(member);
    const image = product.variantImages?.[row.id] ?? product.imageUrl;
    const match = variants.find((v) => v.name === name && v.price_cents === price && v.reference === product.compare_at_price_cents);
    // Un mismo tono puede tener varias referencias de inventario. La bolsa conserva cada ID.
    if (match) {
      match.lots?.push({ ...row, slug: product.slug });
      match.stock_quantity += row.stock_quantity;
      if (variantImages[match.id] === missingPhoto) variantImages[match.id] = image;
      continue;
    }
    variants.push({
      ...row, name, tone: member.tone, size: member.size, price_cents: price,
      reference: product.compare_at_price_cents, gallery: product.images, lots: [{ ...row, slug: product.slug }],
    });
    variantImages[row.id] = image;
  }
  const current = variants.find((v) => v.stock_quantity > 0 && variantImages[v.id] !== missingPhoto)
    ?? variants.find((v) => v.stock_quantity > 0)
    ?? variants.find((v) => variantImages[v.id] !== missingPhoto) ?? variants[0];
  return {
    ...primary,
    name: group.name,
    variants,
    optionName: group.option,
    variantImages,
    initialVariantId: current.id,
    imageUrl: variantImages[current.id],
    base_price_cents: current.price_cents ?? primary.base_price_cents,
    compare_at_price_cents: current.reference ?? null,
    images: current.gallery,
    is_featured: items.some(({ product }) => product.is_featured),
  };
}

// Agrupar después de filtrar impide que otro tono herede la oferta o el precio del seleccionado.
export function groupProducts(products: PublicProduct[]) {
  const slots: (PublicProduct | Item[])[] = [];
  const groups = new Map<string, Item[]>();
  for (const product of products) {
    const entry = bySlug.get(product.slug);
    if (product.snapshot || !entry || product.variants.length !== 1 || product.variants[0].name !== "Estándar") {
      slots.push(product);
      continue;
    }
    const key = [product.store, product.category_id, entry.group.slug].join("/");
    let items = groups.get(key);
    if (!items) {
      items = [];
      slots.push(items);
      groups.set(key, items);
    }
    items.push({ ...entry, product });
  }
  return slots.map((item) => Array.isArray(item) ? combine(item) : item);
}

export function selectedVariant(product: PublicProduct, id?: string | null) {
  const selected = id || product.initialVariantId;
  return selected
    ? product.variants.find((v) => v.id === selected || v.lots?.some((lot) => lot.id === selected))
    : product.variants.find((v) => v.stock_quantity > 0) ?? product.variants[0];
}
