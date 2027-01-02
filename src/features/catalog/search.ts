// Reglas compartidas por la lupa y la página de resultados.
export function normalizeSearch(text: string) {
  return text.normalize("NFD")
    .replace(/[\u0300-\u036f.'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Cada grupo relaciona lo que escribe la clienta con el texto que ya existe
// en los nombres y las categorías. «Lip» también encuentra sets en inglés.
const synonymGroups = [
  { words: ["labial", "labiales", "labio", "labios", "pintalabio", "pintalabios", "lipstick", "lipsticks", "lip", "lips"],
    matches: ["labial", "labio", "lip"] },
  { words: ["rubor", "rubores", "blush", "blushes"], matches: ["rubor", "blush"] },
  { words: ["brillo", "brillos", "gloss", "glosses"], matches: ["brillo", "gloss"] },
  { words: ["perfume", "perfumes", "fragancia", "fragancias", "fragrance", "fragrances"],
    matches: ["perfume", "fragancia", "fragrance"] },
  { words: ["zapatilla", "zapatillas"], matches: ["zapatilla", "calzado"] },
  { words: ["rimel", "rimmel", "mascara", "mascaras"], matches: ["rimel", "rimmel", "mascara"] },
];
const synonyms = new Map(synonymGroups.flatMap(({ words, matches }) =>
  words.map((word) => [word, matches] as const)
));

// Una letra de más, de menos, sustituida o intercambiada con la siguiente.
function oneTypo(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) {
    const [short, long] = a.length < b.length ? [a, b] : [b, a];
    return short.slice(i) === long.slice(i + 1);
  }
  return a.slice(i + 1) === b.slice(i + 1)
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

function alternatives(word: string) {
  const exact = synonyms.get(word);
  if (exact) return exact;
  // Corregir solo términos conocidos y largos. Evitar confundir códigos de
  // tono, marcas cortas o palabras como «brush» y «blush».
  if (/^[a-z]{5,}$/.test(word)) {
    for (const [candidate, matches] of synonyms) {
      if (candidate.length >= 6 && oneTypo(word, candidate)) return [word, ...matches];
    }
  }
  return [word];
}

export function searchTerms(query: string) {
  return normalizeSearch(query).split(" ").filter(Boolean).map(alternatives);
}

export function matchesSearch(terms: string[][], text: string) {
  return terms.every((options) => options.some((word) =>
    word === "lip" ? /\blip/.test(text) : text.includes(word)
  ));
}

export type SearchEntry = {
  name: string;
  slug: string;
  variantId?: string;
  option?: string;
  priceCents: number;
  imageUrl: string;
  available: boolean;
  keywords: string;
};

export function searchPreview(entries: SearchEntry[], query: string, limit = 5) {
  const terms = searchTerms(query);
  if (query.trim() && terms.length === 0) return { products: [], total: 0 };
  const literal = normalizeSearch(query);
  const best = new Map<string, { score: number; entry: SearchEntry }>();

  for (const entry of entries) {
    if (!matchesSearch(terms, entry.keywords)) continue;
    // Mantener el tono que coincide, incluso si otra variante tiene stock.
    let score = (entry.available ? 2 : 0) + (entry.imageUrl.endsWith("/sin-foto.svg") ? 0 : 3);
    if (terms.length) {
      const title = normalizeSearch(entry.name);
      const option = normalizeSearch(entry.option ?? "");
      if (title.includes(literal)) score += 3;
      if (matchesSearch(terms, title)) score += 12;
      if (matchesSearch(terms, title + " " + option)) score += 6;
    }
    const current = best.get(entry.slug);
    if (!current || score > current.score) best.set(entry.slug, { score, entry });
  }

  const products = [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ entry }) => entry);
  return { products, total: best.size };
}

export function suggestProducts(entries: SearchEntry[], query: string, limit?: number) {
  return searchPreview(entries, query, limit).products;
}
