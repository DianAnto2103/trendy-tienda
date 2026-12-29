import assert from "node:assert/strict";
import test from "node:test";
import { reconcileCart } from "../src/features/cart/availability.ts";

const item = {
  productId: "p", variantId: "v", quantity: 4, priceCents: 2500, maxStock: 8,
};
const product = { id: "p", slug: "brillo", name: "Brillo", base_price_cents: 2200 };
const variant = {
  id: "v", product_id: "p", name: "Rosa", stock_quantity: 2,
  price_cents: null, shade_hex: "#AB1234",
};

test("actualiza precio y existencias sin cambiar la cantidad solicitada", () => {
  const [result] = reconcileCart([item], [variant], [product]);
  assert.equal(result.priceCents, 2200);
  assert.equal(result.quantity, 4);
  assert.equal(result.maxStock, 2);
  assert.equal(result.variantName, "Rosa");
  assert.equal(item.priceCents, 2500);
});

test("respeta el precio propio del tono incluso si es cero", () => {
  const [result] = reconcileCart([item], [{ ...variant, price_cents: 0 }], [product]);
  assert.equal(result.priceCents, 0);
});

test("no sustituye tonos agotados, retirados o de otro producto", () => {
  for (const [variants, products] of [
    [[], [product]],
    [[variant], []],
    [[{ ...variant, product_id: "otro" }], [product]],
    [[{ ...variant, stock_quantity: 0 }], [product]],
  ]) {
    const [result] = reconcileCart([item], variants, products);
    assert.equal(result.maxStock, 0);
    assert.equal(result.quantity, 4);
    assert.equal(result.variantId, item.variantId);
  }
});
