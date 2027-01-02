import assert from "node:assert/strict";
import test from "node:test";
import { matchesSearch, normalizeSearch, searchPreview, searchTerms, suggestProducts } from "../src/features/catalog/search.ts";

function entry(name, option, available = true) {
  return {
    name,
    slug: name.toLowerCase().replaceAll(" ", "-"),
    option,
    variantId: option,
    keywords: normalizeSearch([name, option, "Labios"].join(" ")),
    imageUrl: "/images/catalog/" + option + ".jpg",
    priceCents: 10000,
    available,
  };
}

test("la lupa y el catálogo ignoran tildes, puntuación y espacios", () => {
  const text = normalizeSearch("e.l.f.   Lip-Oil · Café");
  assert.ok(matchesSearch(searchTerms("  CAFE elf lip oil "), text));
  assert.ok(matchesSearch(searchTerms("e.l.f."), text));
  assert.ok(!matchesSearch(searchTerms("elf gloss"), text));
  assert.ok(matchesSearch(searchTerms("labiales"), normalizeSearch("Labios")));
  assert.ok(matchesSearch(searchTerms("rubores"), normalizeSearch("Rhode Pocket Blush")));
});

test("una sola sugerencia por producto conserva el tono, su enlace y su precio", () => {
  const chill = entry("Milk Jelly Tint", "Chill");
  const burst = { ...entry("Milk Jelly Tint", "Burst", false), priceCents: 15500 };
  const index = [burst, chill];
  assert.deepEqual(suggestProducts(index, "milk"), [chill]);
  assert.deepEqual(suggestProducts(index, "milk bur"), [burst]);
  assert.deepEqual(suggestProducts(index, "burst chill"), []);
});

test("las sugerencias iniciales están limitadas y admiten una letra y precio cero", () => {
  const entries = Array.from({ length: 7 }, (_, n) => entry("Lip " + n, "Rosa"));
  const gratis = { ...entry("Kiko", "05"), priceCents: 0 };
  entries.push(gratis);
  assert.equal(suggestProducts(entries, "").length, 5);
  assert.deepEqual(suggestProducts(entries, "k"), [gratis]);
  assert.deepEqual(suggestProducts(entries, "??"), []);
  assert.deepEqual(suggestProducts(entries, "inexistente"), []);
});

test("labial encuentra la categoría Labios y los sets nombrados en español e inglés", () => {
  const items = [
    "Dior Forever Labios",
    "Fenty set (labial + liner)",
    "Laneige Glassy Lip Minis",
    "Clinique Cult Classic Lip Duo",
    "Dior Lipstick",
    "Pintalabios",
  ].map(normalizeSearch);
  for (const query of ["labial", "LABIALES", "labios", "labio", "pintalabios", "lipstick", "lipsticks"]) {
    const terms = searchTerms(query);
    for (const name of items) assert.ok(matchesSearch(terms, name), query + " / " + name);
    assert.ok(!matchesSearch(terms, "slip dress"));
    assert.ok(!matchesSearch(terms, "rhode pocket blush rostro"));
  }
});

test("un error al escribir un tipo de producto no cambia marcas, tonos ni números", () => {
  for (const query of ["labail", "labiall", "labal", "lavial", "labailes", "lipstik", "pintalabiso"]) {
    assert.ok(matchesSearch(searchTerms(query), "dior forever labios"), query);
  }
  assert.ok(matchesSearch(searchTerms("kiko labail 05"), "kiko 3d hydra lipgloss 05 labios"));
  assert.ok(!matchesSearch(searchTerms("kiko labial 05"), "kiko 3d hydra lipgloss 06 labios"));
  assert.ok(!matchesSearch(searchTerms("labial elf"), "dior lipstick labios"));
  assert.ok(!matchesSearch(searchTerms("brush"), "pocket blush"));
  assert.ok(!matchesSearch(searchTerms("laxxyz"), "labios"));
});

test("la lupa cuenta productos sin duplicar los tonos y limita solo la vista previa", () => {
  const entries = Array.from({ length: 8 }, (_, n) => entry("Dior " + n, "Rosa"));
  entries.push(entry("Dior 0", "Rojo"), entry("Dior Lipstick", "Rojo"));
  const { products, total } = searchPreview(entries, "lipstick");
  assert.equal(total, 9);
  assert.equal(products.length, 5);
  assert.equal(products[0].name, "Dior Lipstick");
  assert.equal(searchPreview(entries, "labial rojo").total, 2);
  assert.equal(searchPreview(entries, "???").total, 0);
});

test("incluye los sets agotados sin situarlos antes de alternativas con foto y stock", () => {
  const set = { ...entry("Set labial", "Único", false), imageUrl: "/images/catalog/sin-foto.svg" };
  const oil = entry("Elf Lip Oil", "Rosa");
  assert.deepEqual(suggestProducts([set, oil], "labial"), [oil, set]);
});
