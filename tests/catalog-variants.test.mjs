import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import copy from "../src/data/product-copy.json" with { type: "json" };
import data from "../src/data/variant-groups.json" with { type: "json" };
import { productMedia, missingPhoto } from "../src/features/catalog/product-media.ts";
import { publicAttributes } from "../src/features/catalog/attributes.ts";
import { bagLines, resizeLine } from "../src/features/cart/bag-lines.ts";
import { groupProducts, selectedVariant, displayNames, matchingSlugs } from "../src/features/catalog/variant-groups.ts";

function product(slug, price = 5000, stock = 1, reference = null) {
  return {
    slug, id: slug, name: slug, base_price_cents: price, compare_at_price_cents: reference,
    imageUrl: "/images/catalog/sin-foto.svg", store: "collection",
    variants: [{ product_id: slug, id: "id-" + slug, name: "Estándar", price_cents: null, stock_quantity: stock }],
  };
}

test("cada referencia tiene un solo grupo y todas las fotos existen", () => {
  const members = data.groups.flatMap((g) => g.items.map((item) => item.slug));
  assert.equal(new Set(members).size, members.length);
  for (const group of data.groups) {
    assert.ok(group.items.some((item) => item.slug === group.slug));
    assert.ok(group.items.every((item) => item.tone.trim()));
  }
  for (const filename of Object.values(data.photos)) {
    assert.ok(existsSync(new URL("../public/images/shopify/tonos/" + filename, import.meta.url)));
  }
});

test("el catálogo conserva cada ID, el precio propio y el stock de cada tono", () => {
  const input = data.groups.flatMap((g) => g.items.map(({ slug }) => product(slug)));
  const result = groupProducts(input);
  assert.equal(result.length, data.groups.length);
  const lots = result.flatMap((p) => p.variants.flatMap((v) => v.lots));
  assert.deepEqual(lots.map((lot) => lot.product_id).sort(), input.map((p) => p.id).sort());
  assert.equal(result.flatMap((p) => p.variants).reduce((n, v) => n + v.stock_quantity, 0), input.length);
});

test("la oferta de Chill no se aplica a los demás tonos de Milk", () => {
  const [milk] = groupProducts([
    product("milk-jelly-tint-chill", 12000, 1, 18500),
    product("milk-jelly-tint-burst", 15500, 0),
  ]);
  const burst = selectedVariant(milk, "id-milk-jelly-tint-burst");
  assert.equal(burst.stock_quantity, 0);
  assert.equal(burst.price_cents, 15500);
  assert.equal(burst.reference, null);
  assert.equal(selectedVariant(milk).reference, 18500);
  assert.equal(selectedVariant(milk, "otro-id"), undefined);
});

test("un tono duplicado admite ambos enlaces sin duplicar el botón", () => {
  const slug = "rhode-pocket-blush-juice-box";
  const [blush] = groupProducts([product(slug, 18500, 1), product(slug + "-2", 18500, 2)]);
  assert.equal(blush.variants.length, 1);
  assert.equal(selectedVariant(blush, "id-" + slug + "-2").stock_quantity, 3);
  assert.equal(selectedVariant(blush).lots.length, 2);
  assert.equal(displayNames(slug, "Estándar").variantName, "Grande / Juice Box");
  assert.equal(groupProducts([product(slug), product(slug + "-2", 2000)])[0].variants.length, 2);
});

test("la foto del tono sustituye importaciones genéricas y respeta las cargas propias", () => {
  const entry = product("rhode-lip-tint-espresso");
  const specific = productMedia(entry.slug);
  assert.match(specific.imageUrl, /tonos\/rhode-lip-tint-espresso\.jpg$/);
  const custom = { url: "/images/carga-propia.jpg", sort_order: 0, is_primary: false };
  const old = { url: "https://ejemplo.supabase.co/storage/v1/object/public/product-images/catalog/rhode-peptide-lip-tint.jpg", is_primary: true };
  assert.equal(productMedia(entry.slug, [old, custom]).imageUrl, custom.url);
  assert.equal(productMedia("rhode-lip-tint-inexistente").imageUrl, missingPhoto);
  assert.equal(productMedia("otro-tono").imageUrl, missingPhoto);
});

test("las características de una variante se mantienen separadas de las etiquetas internas", () => {
  const first = product("rhode-lip-tint-espresso");
  const second = product("rhode-lip-tint-toast");
  first.attributes = publicAttributes({ collections: ["sale"], finish: "Mate", price_group: "regular", benefits: ["Ligero", false] });
  second.attributes = publicAttributes({ finish: "Natural", size: "10 ml" });
  const [group] = groupProducts([first, second]);
  assert.deepEqual(selectedVariant(group, "id-" + first.slug).details.attributes, { finish: "Mate", benefits: ["Ligero"] });
  assert.deepEqual(selectedVariant(group, "id-" + second.slug).details.attributes, { finish: "Natural", size: "10 ml" });
  assert.equal(publicAttributes({ finish: [], collections: ["sets"] }), null);
});

test("una segunda foto de la variante no reemplaza la principal", () => {
  const image = { url: "/images/b.jpg", variant_id: "id", sort_order: 1, is_primary: false };
  const main = { ...image, url: "/images/a.jpg", is_primary: true };
  const result = productMedia("articulo", [image, main]);
  assert.equal(result.variantImages.id, main.url);
});

test("la bolsa conserva el inventario de cada referencia al variar la cantidad", () => {
  const slugs = matchingSlugs("rhode-pocket-blush-juice-box-2");
  assert.deepEqual(slugs, ["rhode-pocket-blush-juice-box", "rhode-pocket-blush-juice-box-2"]);
  const lots = slugs.map((slug) => ({
    ...displayNames(slug, "Estándar"), variantId: slug + "-id", productId: slug,
    productSlug: slug, priceCents: 18500, quantity: 0, maxStock: 1,
  }));
  const initial = lots.map((lot) => ({ ...lot, quantity: 1 }));
  const lines = bagLines(initial, [lots]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity * lines[0].priceCents, 37000);
  const reduced = resizeLine(initial, lines[0], 1);
  assert.deepEqual(reduced, [initial[0]]);
  const [one] = bagLines(reduced, [lots]);
  assert.equal(one.maxStock, 2);
  assert.deepEqual(resizeLine(reduced, one, 2), initial);
  assert.deepEqual(resizeLine(reduced, one, 3), reduced);
  assert.deepEqual(resizeLine(initial, lines[0], 0), []);
});

test("la bolsa separa opciones sin verificar, con precios distintos o sin stock", () => {
  const item = { variantId: "a", variantName: "Grande / Juice Box", priceCents: 18500, maxStock: 1, quantity: 1 };
  const second = { ...item, variantId: "b" };
  assert.equal(bagLines([item, second]).length, 2);
  for (const diff of [{ maxStock: 0 }, { priceCents: 20000 }, { variantName: "Mini / Juice Box" }]) {
    const lines = bagLines([item, { ...second, ...diff }], [[item, second]]);
    assert.equal(lines.length, 2);
  }
  assert.deepEqual(matchingSlugs("rhode-lip-tint-espresso"), []);
});

test("los textos de las fichas son únicos y solo incluyen contenido editorial", () => {
  const entries = new Map();
  for (const entry of copy) {
    assert.ok(Object.keys(entry).every((key) => ["slugs", "vendor", "description"].includes(key)));
    assert.ok(entry.vendor.trim());
    assert.doesNotMatch(entry.description ?? "", /<[^>]+>|S\/\s*\d/i);
    assert.ok(entry.slugs.length);
    for (const slug of entry.slugs) {
      assert.ok(!entries.has(slug), slug);
      entries.set(slug, entry);
    }
  }
  assert.ok(entries.get("kiko-41").description);
  assert.notEqual(entries.get("kiko-41"), entries.get("kiko-limited-edition-42"));
  assert.ok(entries.get("milk-jelly-tint-chill").description);
  assert.notEqual(entries.get("milk-jelly-tint-chill"), entries.get("milk-jelly-tint-burst"));
});

test("la bolsa respeta el stock aunque el precio sea cero", () => {
  const item = {
    variantId: "a", variantName: "Estándar", productName: "Makeup Eraser",
    priceCents: 0, maxStock: 2, quantity: 1,
  };
  const [line] = bagLines([item]);
  assert.equal(line.priceCents, 0);
  assert.deepEqual(resizeLine([item], line, 2), [{ ...item, quantity: 2 }]);
  assert.deepEqual(resizeLine([item], line, 3), [item]);
  const unavailable = { ...item, maxStock: 0, quantity: 0 };
  const [empty] = bagLines([unavailable]);
  assert.deepEqual(resizeLine([unavailable], empty, 1), [unavailable]);
});
