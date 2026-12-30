// Ejecutar en la raíz del proyecto: node scripts/descargar-shopify.mjs
import { mkdir, writeFile } from "node:fs/promises";

const shop = "https://trendy-collection-1mk859qi.myshopify.com";
const images = {
  "hero-movil.png": "files/Mesa_de_trabajo_1-1.png",
  "hero.png": "files/Calendario_de_Adviento_Navideno_Rosa.png",
  "coleccion-movil.png": "files/Mesa_de_trabajo_3_ec31cfa8-33b3-4e09-956a-22b3c1cacd42.png",
  "coleccion.png": "files/Mesa_de_trabajo_2.png",
  "best-sellers.png": "files/Producto_nitido_con_sombra_suave.png",
  "sets.png": "files/Disenosintitulo_50.png",
  "sale.png": "files/Diseno_sin_titulo_42.png",
  "50-off.png": "files/Diseno_sin_titulo_4.png",
  "labios.jpg": "collections/Trendy_17_b0f9ddb4-17b5-4112-b4bf-784129875a38.jpg",
  "rostro.jpg": "collections/Corrector_Camo_Hidratante_e.l.f.jpg",
  "ojos.png": "files/Fotodeproductoclarayrealista_1.png",
  "skincare.png": "files/Trendy_12_468f7ccb-f25a-442d-b8dc-79ea775aa565.png",
  "fragancias.jpg": "collections/Bruma_de_perfume_Sol_de_Janeiro_62.jpg",
  "especiales.png": "files/Fotodeproductonitidayrealista.png",
};

await mkdir("public/images/shopify", { recursive: true });
for (const [name, path] of Object.entries(images)) {
  const width = name.startsWith("hero.") || name === "coleccion.png" ? 2400 : 1200;
  const res = await fetch(`${shop}/cdn/shop/${path}?width=${width}`);
  if (!res.ok) { console.error("FALLÓ", name, res.status); continue; }
  await writeFile(`public/images/shopify/${name}`, Buffer.from(await res.arrayBuffer()));
  console.log("OK", name);
}

// Respaldo de los productos públicos, con los enlaces de sus fotos
const products = [];
for (let page = 1; ; page++) {
  const res = await fetch(`${shop}/products.json?limit=250&page=${page}`);
  if (!res.ok) { console.error("No se pudo respaldar productos:", res.status); break; }
  const batch = (await res.json()).products;
  if (!batch.length) break;
  products.push(...batch);
}
await writeFile("shopify-productos.json", JSON.stringify(products, null, 2));
console.log("Productos respaldados:", products.length);