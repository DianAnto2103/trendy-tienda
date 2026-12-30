import { existsSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  inCategory,
  inCollection,
  merchandising,
  storeCatalog,
  storefrontCategories,
  storeFor,
} from "../src/features/catalog/taxonomy.ts";

test("las secciones de Collection y Store conservan sus categorías y orden", () => {
  const slugs = (store) => storefrontCategories
    .map((category) => category.slug)
    .filter((slug) => storeFor(slug) === store);
  assert.deepEqual(slugs("collection"), ["labios", "rostro", "ojos", "skincare", "fragancias", "especiales"]);
  assert.deepEqual(slugs("store"), ["baby-kids", "salud-y-cuidado-personal", "juguetes", "ropa-y-calzado"]);
  assert.equal(storeFor(storeCatalog), "store");
  assert.equal(storeFor("sets"), "collection");
  assert.equal(inCategory({ store: "store" }, "catalogo-trendy-collections"), false);
  assert.equal(inCategory({ store: "collection" }, storeCatalog), false);
});

test("los grupos anteriores y las selecciones secundarias conservan la categoría principal", () => {
  const product = {
    category: { slug: "labios" },
    ...merchandising({ price_group: "remate-s-50", collections: ["especiales", "sets", 1] }),
  };
  assert.deepEqual(product.collections, ["especiales", "sets"]);
  assert.equal(inCategory(product, "labios"), true);
  assert.equal(inCategory(product, "especiales"), true);
  assert.equal(inCategory(product, "remate-s-50"), true);
  assert.equal(inCategory(product, "ojos"), false);
  assert.equal(inCollection(product, "sets", 5000), true);
  assert.equal(inCollection(product, "sale", 5000), false);
  assert.deepEqual(merchandising(null).collections, []);
});

test("SALE y 50% OFF reflejan el precio que se agrega a la bolsa", () => {
  const elf = { compare_at_price_cents: 6500 };
  const milk = { compare_at_price_cents: 18500 };
  assert.equal(inCollection(elf, "sale", 3250), true);
  assert.equal(inCollection(elf, "50-off", 3250), true);
  assert.equal(inCollection(milk, "sale", 12000), true);
  assert.equal(inCollection(milk, "50-off", 12000), false);
  assert.equal(inCollection({ ...elf, collections: ["sale"] }, "sale", 6500), false);
  assert.equal(inCollection({ compare_at_price_cents: null }, "50-off", 0), false);
});

test("Baby Kids incluye la referencia infantil de Store sin cambiar su categoría original", () => {
  const item = { slug: "off-repelente-para-la-piel-de-ninos-en-spray-118-ml", store: "store", category: { slug: "salud-y-cuidado-personal" } };
  assert.ok(inCategory(item, "baby-kids"));
  assert.ok(inCategory(item, "salud-y-cuidado-personal"));
  assert.equal(inCategory({ ...item, store: "collection" }, "baby-kids"), false);
});

test("cada categoría pública tiene una portada local", () => {
  for (const { name, image } of storefrontCategories) {
    assert.ok(existsSync(new URL(`../public/images/${image}.jpg`, import.meta.url)), name);
  }
});
