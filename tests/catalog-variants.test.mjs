import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import data from "../src/data/variant-groups.json" with { type: "json" };
import { groupProducts, selectedVariant, withVariantPhoto, displayNames } from "../src/features/catalog/variant-groups.ts";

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
  const specific = withVariantPhoto(entry);
  assert.match(specific.imageUrl, /tonos\/rhode-lip-tint-espresso\.jpg$/);
  const custom = { ...entry, imageUrl: "/images/carga-propia.jpg" };
  assert.equal(withVariantPhoto(custom).imageUrl, custom.imageUrl);
});
