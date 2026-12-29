import assert from "node:assert/strict";
import test from "node:test";
import {
  exportProductCsv,
  parseProductCsv,
  ProductCsvError,
} from "../src/features/admin/product-csv.ts";

const product = {
  id: "00000000-0000-0000-0000-000000000001",
  slug: "gloss-personalizado",
  name: "Gloss",
  short_description: 'Brillo, "rosa"',
  description: "Primera línea\nSegunda línea",
  is_featured: true,
  base_price_cents: 2000,
  compare_at_price_cents: 3100,
  status: "active",
  category_id: "00000000-0000-0000-0000-000000000002",
};

test("exportar e importar conserva producto, precios, tonos y variantes ocultas", () => {
  const variants = [
    {
      id: "00000000-0000-0000-0000-000000000003",
      name: "Rose",
      sku: "TEST-1",
      shade_hex: "#AB1234",
      price_cents: 2500,
      stock_quantity: 1,
      is_active: false,
      sort_order: 0,
      presentation: "15 ml",
    },
    {
      id: "00000000-0000-0000-0000-000000000004",
      name: "Cereza",
      stock_quantity: 0,
      is_active: true,
      sort_order: 1,
    },
  ];
  const csv = exportProductCsv([{ ...product, category_name: "Labios", variants }]);
  const groups = parseProductCsv(csv);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].product, product);
  assert.deepEqual(groups[0].variants, variants);
});

test("un producto sin variantes no recibe una variante ficticia", () => {
  const csv = exportProductCsv([{ ...product, variants: [] }]);
  assert.deepEqual(parseProductCsv(csv)[0].variants, []);
});

test("el CSV antiguo preserva los campos omitidos y separa precio efectivo y base", () => {
  const csv = "CATEGORÍA,PRODUCTO,PRECIO (S/),ESTADO,VARIANTE,SKU,STOCK\nLabios,Gloss,25.00,active,Rose,TEST,1";
  const [group] = parseProductCsv(csv);
  assert.equal(group.product.base_price_cents, undefined);
  assert.equal(group.product.is_featured, undefined);
  assert.deepEqual(group.variants[0], {
    name: "Rose", sku: "TEST", price_cents: 2500, stock_quantity: 1,
  });
});

test("admite punto y coma y precio con coma decimal", () => {
  const [group] = parseProductCsv("nombre;precio;variante\nLabial;1,20;Cerezo");
  assert.equal(group.product.base_price_cents, 120);
});

test("rechaza importes y registros ambiguos antes de escribir", () => {
  for (const csv of [
    "nombre,precio\nLabial,-1",
    "nombre,precio\nLabial,2.222",
    "nombre,precio\nLabial,1,2",
    'nombre,precio\nLabial,"1',
    "nombre,precio,stock\nLabial,4,-1",
    "nombre,precio,stock\nLabial,2,1\nLabial,3,2",
    "nombre,precio,sku\nLabial,2,H\nDelineador,2,H",
    "nombre,precio\n" + "Labial,1\n".repeat(501),
  ]) assert.throws(() => parseProductCsv(csv), ProductCsvError);
});


test("la fila identificada por SKU o ID no renombra la variante si falta su nombre", () => {
  const csv = [
    "nombre,precio,sku,variante_id,stock",
    "Gloss,20,TEST-1,,0",
    "Gloss,20,,00000000-0000-0000-0000-000000000003,3",
  ].join("\n");
  const [group] = parseProductCsv(csv);
  assert.deepEqual(group.variants, [
    { sku: "TEST-1", stock_quantity: 0 },
    { id: "00000000-0000-0000-0000-000000000003", stock_quantity: 3 },
  ]);
});
