# Modelo de Datos (Propuesta) — TRENDY

> El diagrama recoge el diseño propuesto. El esquema implementado está en `supabase/migrations/`.

### Clasificación de Collection y Store

El campo `products.category_id` indica la categoría principal. El catálogo separa las tiendas mediante los slugs definidos en `src/features/catalog/taxonomy.ts`. Store incluye Salud y cuidado personal, Juguetes, Ropa y calzado y el grupo general `catalogo-trendy-store` para artículos sin subcategoría. Collection incluye Labios, Rostro, Ojos, Skincare, Fragancias y Especiales. SETS también admite productos con categoría principal `sets`.

Los campos opcionales de `products.attributes` conservan las agrupaciones adicionales sin duplicar artículos ni existencias.

- `collections` contiene los slugs de las selecciones editoriales, como `sets`, `especiales`, `best-sellers` y `nuevos-productos`.
- `price_group` conserva el grupo de precio anterior para los enlaces de catálogo existentes.
- `shopify_order` establece la posición de los artículos del catálogo de Store importados de Shopify.

La referencia de orden de Collection está en `src/data/catalog-order.json`. Guarda los slugs locales en el orden de las secciones de Shopify, incluido el orden «Más vendidos» del catálogo. Es una captura manual, no una sincronización de ventas. Cuando Shopify agrupa tonos, se coloca una referencia al inicio y se conservan los demás tonos y artículos de Supabase a continuación. Los artículos que ya no están activos se omiten.

SALE compara el precio vigente de la variante con `compare_at_price_cents`. 50% OFF exige que el precio vigente sea exactamente la mitad del precio de referencia. Los artículos activos sin existencias siguen visibles como agotados.

### Tonos, tamaños y fotografías

El catálogo público agrupa las referencias de `src/data/variant-groups.json` por slug, tienda y categoría. Solo agrupa fichas de Supabase con una única variante activa llamada Estándar. El inventario, el editor y la importación CSV conservan sus registros originales. Si cambia un slug, también hay que actualizar el índice de variantes.

Cada opción conserva el precio efectivo, el precio de referencia, la foto y las existencias de su ficha. Si dos registros del mismo tono y tamaño tienen precios iguales, comparten el selector. La bolsa asigna las unidades a sus respectivos identificadores y verifica cada línea en Supabase. Los enlaces antiguos siguen abriendo su variante.

La sección `photos` identifica imágenes públicas de Shopify disponibles en `public/images/shopify/tonos`. La sección `unrelatedImages` evita reutilizar fotos antiguas que corresponden a otro artículo. Una foto propia subida desde el administrador tiene prioridad. Para añadir una variante a una familia existente se indica su slug, tono y, cuando corresponda, tamaño. Los grupos y las fotos se mantienen de forma manual.

El listado de administración permite filtrar referencias sin foto. Se usa el mismo criterio que en la tienda, con prioridad para fotos propias de Supabase y coincidencias exactas de variante. Los campos públicos de cada tono se muestran en su ficha. Las etiquetas internas de organización no se incluyen en las características.

Para previsualizar la sincronización de fotos se puede ejecutar `node scripts/sync-catalog-images.mjs --dry-run`. Al ejecutar el script sin esa opción se añaden solo coincidencias exactas y se omiten productos que ya tienen fotos propias. La sincronización no elimina archivos ni reemplaza las fotos administradas manualmente.

### Guardado del catálogo

Aplicar las migraciones en orden antes de activar la nueva versión. La migración
`202612290004_save_catalog_product.sql` añade una función de PostgreSQL para el alta
manual y la importación CSV. Requiere una sesión de administrador y conserva las
políticas RLS. Si falta la función, la aplicación detiene estas operaciones.

Cada producto y sus variantes se guardan en una transacción. Se valida la estructura
del CSV completo antes de escribir. Un conflicto de base de datos revierte el producto
afectado y detiene la importación. Se indica cuántos productos anteriores quedaron guardados.
Los archivos nuevos conservan identificadores y separan el precio base del precio por
tono. En archivos antiguos, «PRECIO (S/)» indica el precio efectivo del tono.
En las actualizaciones, los campos opcionales vacíos conservan los datos existentes.
Para eliminar un valor opcional, utilizar el editor. Los SKU no se transfieren entre productos.

En Inventario y el panel, stock bajo significa una variante activa con cinco unidades
o menos. El total pagado por cliente solo suma pedidos pagados y no cancelados.

---

## 1. Principios de diseño

- **Motor:** PostgreSQL en Supabase.
- **Claves primarias:** `uuid` generados con `gen_random_uuid()` para evitar enumeración trivial de IDs (y `order_number` legible único para clientes).
- **Valores monetarios:** Propuesta recomendada: almacenar en **enteros de la unidad mínima (céntimos)** (ej. `S/ 49.90` → `4990`, sufijo `_cents`) para evitar errores de redondeo de punto flotante. *Alternativa evaluada: `numeric(12,2)`. Ver `docs/DECISIONS.md` (`PENDIENTE DE CONFIRMACIÓN`).*
- **Moneda:** Campo `currency` (valor por defecto `PENDIENTE DE CONFIRMACIÓN`, ej. `'PEN'`).
- **Variantes e inventario:** El inventario de productos con tonos o presentaciones se controla **a nivel de `product_variants`**. Incluso un producto sin tonos visibles puede tener 1 variante por defecto para unificar la lógica de carrito, stock y pedidos.
- **Snapshots históricos:** `order_items` guarda copia del nombre, variante, SKU y precio unitario al momento de la compra.
- **Auditoría:** `created_at` y `updated_at` (`timestamptz`) con trigger automático en las tablas principales.
- **Extensibilidad:** Permite sumar cupones, direcciones guardadas, reseñas o marcas sin reconstruir el núcleo.

---

## 2. Diagrama Entidad-Relación

```mermaid
erDiagram
    PROFILES ||--o{ ORDERS : realiza
    CATEGORIES ||--o{ CATEGORIES : subcategoria
    CATEGORIES ||--o{ PRODUCTS : agrupa
    PRODUCTS ||--o{ PRODUCT_VARIANTS : tiene
    PRODUCTS ||--o{ PRODUCT_IMAGES : muestra
    PRODUCT_VARIANTS ||--o{ PRODUCT_IMAGES : ilustra
    ORDERS ||--|{ ORDER_ITEMS : contiene
    PRODUCTS ||--o{ ORDER_ITEMS : referencia
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : vende
    ORDERS ||--o{ PAYMENT_EVENTS : registra

    PROFILES {
        uuid id PK
        text email
        text full_name
        text phone
        text role
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        uuid id PK
        uuid parent_id FK
        text name
        text slug UK
        text description
        text image_url
        int sort_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCTS {
        uuid id PK
        uuid category_id FK
        text name
        text slug UK
        text short_description
        text description
        int base_price_cents
        int compare_at_price_cents
        boolean has_variants
        text status
        boolean is_featured
        text seo_title
        text seo_description
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCT_VARIANTS {
        uuid id PK
        uuid product_id FK
        text sku UK
        text name
        text shade_hex
        text presentation
        int price_cents
        int stock_quantity
        boolean is_active
        int sort_order
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCT_IMAGES {
        uuid id PK
        uuid product_id FK
        uuid variant_id FK
        text storage_path
        text url
        text alt_text
        boolean is_primary
        int sort_order
        timestamptz created_at
    }

    ORDERS {
        uuid id PK
        text order_number UK
        uuid user_id FK
        text customer_email
        text customer_name
        text customer_phone
        jsonb shipping_address
        text currency
        int subtotal_cents
        int shipping_cents
        int discount_cents
        int total_cents
        text status
        text payment_status
        text culqi_charge_id
        text culqi_order_id
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        uuid variant_id FK
        text product_name
        text variant_name
        text sku
        int unit_price_cents
        int quantity
        int line_total_cents
        timestamptz created_at
    }

    PAYMENT_EVENTS {
        uuid id PK
        uuid order_id FK
        text provider
        text event_id UK
        text event_type
        jsonb payload
        timestamptz processed_at
        timestamptz created_at
    }
```

---

## 3. Definición de tablas

### 3.1 `profiles`
Vinculada 1:1 con `auth.users`.
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK, FK → `auth.users(id) ON DELETE CASCADE` |
| `email` | `text` | Sí | Sincronizado con Auth |
| `full_name` | `text` | No | Nombre completo |
| `phone` | `text` | No | Teléfono de contacto |
| `role` | `text` | Sí | `DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff'))` — roles exactos `PENDIENTE DE CONFIRMACIÓN` |
| `created_at` | `timestamptz` | Sí | `DEFAULT now()` |
| `updated_at` | `timestamptz` | Sí | `DEFAULT now()` |

### 3.2 `categories`
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `parent_id` | `uuid` | No | FK → `categories(id) ON DELETE SET NULL` (soporte subcategorías) |
| `name` | `text` | Sí | Nombre visible |
| `slug` | `text` | Sí | `UNIQUE`, URL amigable |
| `description` | `text` | No | Descripción de categoría |
| `image_url` | `text` | No | Imagen de portada |
| `sort_order` | `integer` | Sí | `DEFAULT 0` |
| `is_active` | `boolean` | Sí | `DEFAULT true` |
| `created_at` / `updated_at` | `timestamptz` | Sí | `DEFAULT now()` |

### 3.3 `products`
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `category_id` | `uuid` | No | FK → `categories(id) ON DELETE SET NULL` |
| `name` | `text` | Sí | Nombre del producto |
| `slug` | `text` | Sí | `UNIQUE`, URL amigable |
| `short_description` | `text` | No | Resumen para cards/cabecera |
| `description` | `text` | No | Descripción detallada (modo de uso, ingredientes, etc.) |
| `base_price_cents` | `integer` | Sí | `CHECK (base_price_cents >= 0)` |
| `compare_at_price_cents` | `integer` | No | `CHECK (compare_at_price_cents >= 0)` (precio anterior opcional) |
| `has_variants` | `boolean` | Sí | `DEFAULT true` |
| `status` | `text` | Sí | `DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived'))` |
| `is_featured` | `boolean` | Sí | `DEFAULT false` |
| `seo_title` / `seo_description` | `text` | No | Metadatos SEO |
| `created_at` / `updated_at` | `timestamptz` | Sí | `DEFAULT now()` |

> *Campos futuros opcionales (no incluidos hasta confirmarse):* `brand`, `ingredients`, `how_to_use`, `finish_type`, `skin_type`, `tags`.

### 3.4 `product_variants`
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `product_id` | `uuid` | Sí | FK → `products(id) ON DELETE CASCADE` |
| `sku` | `text` | No | `UNIQUE` cuando no es nulo |
| `name` | `text` | Sí | Ej. `"01 Rose Nude"`, `"Estándar"` |
| `shade_hex` | `text` | No | Color swatch opcional (ej. `#C97B7D`), `CHECK` de formato hex |
| `presentation` | `text` | No | Ej. `"30 ml"`, `"Mini"`, `"Full size"` |
| `price_cents` | `integer` | No | `CHECK (price_cents >= 0)` — si es `NULL`, usa `products.base_price_cents` |
| `stock_quantity` | `integer` | Sí | `DEFAULT 0 CHECK (stock_quantity >= 0)` |
| `is_active` | `boolean` | Sí | `DEFAULT true` |
| `sort_order` | `integer` | Sí | `DEFAULT 0` |
| `created_at` / `updated_at` | `timestamptz` | Sí | `DEFAULT now()` |

### 3.5 `product_images`
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `product_id` | `uuid` | Sí | FK → `products(id) ON DELETE CASCADE` |
| `variant_id` | `uuid` | No | FK → `product_variants(id) ON DELETE SET NULL` (permite foto por tono) |
| `storage_path` | `text` | Sí | Ruta en bucket de Supabase Storage |
| `url` | `text` | Sí | URL pública o derivada del bucket |
| `alt_text` | `text` | Sí | Texto alternativo para accesibilidad/SEO |
| `is_primary` | `boolean` | Sí | `DEFAULT false` |
| `sort_order` | `integer` | Sí | `DEFAULT 0` |
| `created_at` | `timestamptz` | Sí | `DEFAULT now()` |

### 3.6 `orders`
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `order_number` | `text` | Sí | `UNIQUE`, ej. `TRD-2026-0001` |
| `user_id` | `uuid` | No | FK → `profiles(id) ON DELETE SET NULL` (nullable si invitado) |
| `customer_email` | `text` | Sí | Email del comprador |
| `customer_name` | `text` | Sí | Nombre completo |
| `customer_phone` | `text` | Sí | Teléfono de contacto |
| `shipping_address` | `jsonb` | Sí | Dirección estructurada (campos exactos `PENDIENTE DE CONFIRMACIÓN`: dept/prov/dist/ref) |
| `currency` | `text` | Sí | `PENDIENTE DE CONFIRMACIÓN` (ej. `'PEN'`) |
| `subtotal_cents` | `integer` | Sí | `CHECK (subtotal_cents >= 0)` |
| `shipping_cents` | `integer` | Sí | `DEFAULT 0 CHECK (shipping_cents >= 0)` |
| `discount_cents` | `integer` | Sí | `DEFAULT 0 CHECK (discount_cents >= 0)` |
| `total_cents` | `integer` | Sí | `CHECK (total_cents = subtotal_cents + shipping_cents - discount_cents AND total_cents >= 0)` |
| `status` | `text` | Sí | `CHECK (status IN ('pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'))` |
| `payment_status` | `text` | Sí | `CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded'))` |
| `culqi_charge_id` | `text` | No | `UNIQUE` cuando no es nulo |
| `culqi_order_id` | `text` | No | `UNIQUE` cuando no es nulo |
| `notes` | `text` | No | Observaciones del cliente o internas |
| `created_at` / `updated_at` | `timestamptz` | Sí | `DEFAULT now()` |

### 3.7 `order_items`
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `order_id` | `uuid` | Sí | FK → `orders(id) ON DELETE CASCADE` |
| `product_id` | `uuid` | No | FK → `products(id) ON DELETE SET NULL` |
| `variant_id` | `uuid` | No | FK → `product_variants(id) ON DELETE SET NULL` |
| `product_name` | `text` | Sí | Snapshot |
| `variant_name` | `text` | Sí | Snapshot |
| `sku` | `text` | No | Snapshot |
| `unit_price_cents` | `integer` | Sí | `CHECK (unit_price_cents >= 0)` |
| `quantity` | `integer` | Sí | `CHECK (quantity > 0)` |
| `line_total_cents` | `integer` | Sí | `CHECK (line_total_cents = unit_price_cents * quantity)` |
| `created_at` | `timestamptz` | Sí | `DEFAULT now()` |

### 3.8 `payment_events` (`PROPUESTA` — auditoría e idempotencia Culqi)
| Columna | Tipo | Obligatorio | Restricción / Notas |
| --- | --- | --- | --- |
| `id` | `uuid` | Sí | PK |
| `order_id` | `uuid` | No | FK → `orders(id) ON DELETE SET NULL` |
| `provider` | `text` | Sí | `DEFAULT 'culqi'` |
| `event_id` | `text` | Sí | `UNIQUE` (clave de idempotencia del webhook) |
| `event_type` | `text` | Sí | Ej. `charge.creation.succeeded` |
| `payload` | `jsonb` | Sí | Payload sanitizado (nunca datos de tarjeta) |
| `processed_at` | `timestamptz` | No | Marca de procesamiento efectivo |
| `created_at` | `timestamptz` | Sí | `DEFAULT now()` |

---

## 4. Índices recomendados

- `categories`: `(parent_id)`, `(is_active, sort_order)`.
- `products`: `(category_id)`, `(status, is_featured)`, índice de búsqueda de texto (`GIN` sobre `to_tsvector('spanish', name || ' ' || coalesce(short_description, ''))`).
- `product_variants`: `(product_id, is_active, sort_order)`.
- `product_images`: `(product_id, sort_order)`, `(variant_id)`.
- `orders`: `(user_id)`, `(status, created_at DESC)`, `(payment_status)`, `(customer_email)`.
- `order_items`: `(order_id)`, `(variant_id)`.
- `payment_events`: `(order_id)`, `(provider, event_type)`.

---

## 5. Políticas RLS (Row Level Security) — Propuesta

RLS debe estar **habilitado en todas las tablas** desde la primera migración.  
Helper recomendado: función `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = public`) que comprueba `role = 'admin'` en `profiles` para `auth.uid()` (evitando recursión en políticas de `profiles`).

| Tabla | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
| --- | --- | --- | --- | --- |
| `profiles` | Propio usuario o admin | Trigger de Auth | Propio usuario (sin cambiar `role`) o admin | Solo admin |
| `categories` | Público si `is_active = true`; admin todo | Solo admin | Solo admin | Solo admin |
| `products` | Público si `status = 'active'`; admin todo | Solo admin | Solo admin | Solo admin |
| `product_variants` | Público si variante y producto padre activos; admin todo | Solo admin | Solo admin | Solo admin |
| `product_images` | Público si producto padre activo; admin todo | Solo admin | Solo admin | Solo admin |
| `orders` | Usuario autenticado dueño (`user_id = auth.uid()`) o admin | Solo servidor (`service_role` / RPC) | Solo servidor / admin | Denegado (usar cancelación) |
| `order_items` | Dueño del pedido o admin | Solo servidor (`service_role` / RPC) | Solo servidor / admin | Denegado |
| `payment_events` | Solo admin | Solo servidor (`service_role`) | Solo servidor (`service_role`) | Denegado |

> **Nota para consulta de pedidos sin cuenta:** si se confirma checkout como invitado, se expondrá una consulta server-side controlada (por ejemplo `order_number` + `customer_email` o token firmado), nunca `SELECT` público abierto sobre `orders`.

---

## 6. Storage (Supabase Storage) — Propuesta

- Bucket público de lectura: `product-images`.
  - Lectura pública de objetos.
  - Subida/actualización/borrado restringido a usuarios con `is_admin()`.
  - Validar en servidor tipo MIME (`image/jpeg`, `image/png`, `image/webp`) y peso máximo (valor exacto `PENDIENTE DE CONFIRMACIÓN`).

---

## 7. Integridad de inventario

Para evitar sobreventa (*race conditions*) cuando dos clientes compran el último tono simultáneamente:
- Usar una función RPC en PostgreSQL que ejecute `UPDATE product_variants SET stock_quantity = stock_quantity - $qty WHERE id = $id AND stock_quantity >= $qty` dentro de una transacción.
- Si ninguna fila se actualiza, revertir la transacción y devolver error de stock insuficiente.
- La decisión de **cuándo** descontar/reservar stock (al crear orden pendiente vs. al confirmar pago) está `PENDIENTE DE CONFIRMACIÓN`.
