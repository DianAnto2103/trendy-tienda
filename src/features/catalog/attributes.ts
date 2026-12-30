import type { ProductAttributes } from "@/types/database";

export type { ProductAttributes };

export const FINISH_OPTIONS = [
  "Mate",
  "Satinado",
  "Natural",
  "Luminoso",
  "Brillante",
  "Cremoso",
  "Shimmer / Glitter",
] as const;

export const COVERAGE_OPTIONS = ["Ligera", "Media", "Alta", "Total"] as const;

export const SKIN_TYPE_OPTIONS = [
  "Todo tipo de piel",
  "Piel grasa",
  "Piel seca",
  "Piel mixta",
  "Piel sensible",
  "Piel madura",
] as const;

export const BENEFIT_OPTIONS = [
  "Larga duración",
  "Hidratante",
  "Alta pigmentación",
  "Resistente al agua",
  "No transferible",
  "Ligero en la piel",
  "Fácil de difuminar",
  "Con protección SPF",
  "Libre de fragancia",
] as const;

export const CERTIFICATION_OPTIONS = [
  "Vegano",
  "Cruelty free",
  "Hipoalergénico",
  "Libre de parabenos",
  "Probado dermatológicamente",
] as const;

// Claves que edita el formulario. El resto de `attributes` no se toca.
export const ATTRIBUTE_KEYS: string[] = [
  "finish", "coverage", "skinTypes", "benefits", "certifications", "size", "ingredients", "howToUse",
];

const MAX_SIZE = 40;
const MAX_INGREDIENTS = 2000;
const MAX_HOW_TO_USE = 1000;

function pickOne(value: FormDataEntryValue | null, allowed: readonly string[]) {
  const text = typeof value === "string" ? value.trim() : "";
  return allowed.includes(text) ? text : undefined;
}

function pickMany(values: FormDataEntryValue[], allowed: readonly string[]) {
  const picked = values.filter(
    (value): value is string => typeof value === "string" && allowed.includes(value)
  );
  return picked.length > 0 ? [...new Set(picked)] : undefined;
}

function cleanText(value: FormDataEntryValue | null, max: number) {
  const text = typeof value === "string" ? value.trim().slice(0, max) : "";
  return text || undefined;
}

/**
 * Lee las características del formulario y descarta cualquier valor que no
 * pertenezca a las listas permitidas. Se ejecuta siempre en el servidor.
 */
export function parseAttributesFromForm(formData: FormData): ProductAttributes {
  const result: ProductAttributes = {
    finish: pickOne(formData.get("attrFinish"), FINISH_OPTIONS),
    coverage: pickOne(formData.get("attrCoverage"), COVERAGE_OPTIONS),
    skinTypes: pickMany(formData.getAll("attrSkinTypes"), SKIN_TYPE_OPTIONS),
    benefits: pickMany(formData.getAll("attrBenefits"), BENEFIT_OPTIONS),
    certifications: pickMany(formData.getAll("attrCertifications"), CERTIFICATION_OPTIONS),
    size: cleanText(formData.get("attrSize"), MAX_SIZE),
    ingredients: cleanText(formData.get("attrIngredients"), MAX_INGREDIENTS),
    howToUse: cleanText(formData.get("attrHowToUse"), MAX_HOW_TO_USE),
  };

  // JSON no admite `undefined`: se quitan las claves vacías.
  return Object.fromEntries(
    Object.entries(result).filter(([, value]) => value !== undefined)
  ) as ProductAttributes;
}

export function hasAttributes(attributes?: ProductAttributes | null): boolean {
  return Boolean(attributes && Object.keys(attributes).some((key) => ATTRIBUTE_KEYS.includes(key)));
}

// Seleccionar solo campos públicos, sin las etiquetas de organización interna.
export function publicAttributes(raw: unknown): ProductAttributes | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const fields = raw as Record<string, unknown>;
  const result: ProductAttributes = {};
  for (const key of ["finish", "coverage", "size", "ingredients", "howToUse"] as const) {
    const value = fields[key];
    if (typeof value === "string" && value.trim()) result[key] = value.trim();
  }
  for (const key of ["skinTypes", "benefits", "certifications"] as const) {
    const value = fields[key];
    if (!Array.isArray(value)) continue;
    const items = value.filter((item): item is string => typeof item === "string" && !!item.trim());
    if (items.length) result[key] = [...new Set(items)];
  }
  return hasAttributes(result) ? result : null;
}
