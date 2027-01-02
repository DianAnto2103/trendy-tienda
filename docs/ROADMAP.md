# Roadmap por Fases — TRENDY

> **En revisión visual** · Fase 1 con el inventario de Supabase.
> **Principio:** No se avanza a implementar fases completas en paralelo sin cerrar dependencias y validaciones clave del cliente.

---

## FASE 0 — Organización y diagnóstico *(En curso)*

- **Objetivo:** Establecer una base ordenada, segura, documentada y lista para trabajo simultáneo de dos desarrolladores.
- **Responsables:** Ambos (liderada inicialmente en auditoría y docs).
- **Dependencias:** Ninguna.

| ID | Tarea | Resp. | Prioridad | Estado |
| --- | --- | --- | --- | --- |
| F0-01 | Auditoría técnica del repositorio, configs y Git | Ambos | P0 | Hecho |
| F0-02 | Reorganizar base en `src/` (`app/(store)`, `components/ui`, `lib`) y crear `.env.example` | Ambos | P0 | Hecho |
| F0-03 | Crear documentación centralizada (`README.md`, `AGENTS.md`, `docs/*`) | Ambos | P0 | Hecho |
| F0-04 | Validar `tsc`, `lint` y `build` tras reorganización | Ambos | P0 | Hecho |
| F0-05 | Configurar tablero Kanban en GitHub Projects y proteger rama `main` | Ambos | P0 | Pendiente |
| F0-06 | Reunión de levantamiento con el cliente para resolver ítems `PENDIENTE DE CONFIRMACIÓN` | Ambos | P0 | Pendiente |
| F0-07 | Corregir mapeo de fuente (`--font-sans`) y `<html lang="es">` + metadata base | Dev A | P1 | Pendiente |

- **Criterios de aceptación (DoD):** Estructura limpia bajo `src/`, documentación creada y commiteada en repo, tablero Kanban activo, requisitos críticos confirmados o explícitamente listados, `lint`/`tsc`/`build` en verde.

---

## FASE 1 — Diseño y prototipo

- Usar la tienda de Shopify de Trendy como referencia visual en escritorio, tablet y móvil.

### Revisión de la tienda pública

- [x] Inicio con las dos portadas, cambio de imagen al pasar el cursor y acceso por teclado.
- [x] Collection con campañas, secciones, categorías y formulario de productos a pedido.
- [x] Store con cuatro categorías, incluida Baby Kids, y productos del catálogo local.
- [x] Búsqueda por tono, filtros por tienda y categoría, orden y disponibilidad.
- [x] Fichas con opciones de tamaño y tono, galería y carrito con verificación de precios y stock.
- [ ] Completar las fotos específicas que faltan y obtener la aprobación visual.

El encabezado mantiene el logotipo al desplegar el menú y permite acceder a la cuenta en una ventana flotante. La lupa filtra un índice público de sugerencias por nombre, categoría y tono. El catálogo y el carrito consultan sus datos por separado.

La página `/carrito` permite modificar las cantidades y revisar el subtotal. Al abrirla se verifican las existencias y los precios. La compra simulada se ofrece solo en modo de vista previa.

El catálogo publicado por Supabase determina los productos, precios y existencias. El precio de S/ 0,00 es válido y se puede añadir el producto al carrito cuando hay stock. Las descripciones de `src/data/product-copy.json` completan únicamente fichas coincidentes sin texto propio. Las portadas se guardan en `public/images/shopify/secciones`.

Los formularios de novedades y productos a pedido preparan un borrador de correo. El descuento de bienvenida queda pendiente para la fase de checkout.

- **Dependencias:** F0-06 (lineamientos visuales, paleta/logo o confirmación de usar placeholders temporales).
- **Dependencias npm sugeridas:** solo componentes `shadcn/ui` necesarios (`input`, `sheet`, `badge`, `separator`, `skeleton`, etc.).

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F1-01 | Definir design tokens en `src/app/globals.css` (paleta, tipografía, radios, espaciado) | Dev A | P0 |
| F1-02 | Crear layout de tienda (`Header`, navegación responsive, `Footer`, drawer móvil) | Dev A | P0 |
| F1-03 | Definir contratos TypeScript temporales (`src/types/catalog.ts`) y mocks coherentes con `docs/DATABASE.md` | Ambos | P0 |
| F1-04 | Construir página de inicio (`/`) | Dev A | P0 |
| F1-05 | Construir catálogo (`/catalogo`) con UI de búsqueda y filtros | Dev A | P0 |
| F1-06 | Construir ficha de producto (`/producto/[slug]`) con galería y selector de tonos/variantes | Dev A | P0 |
| F1-07 | Construir la página del carrito (`/carrito`) | Dev A | P1 |
| F1-08 | Validación del prototipo con el cliente y ajuste de feedback | Ambos | P0 |

- **Criterios de aceptación:** Navegación completa y responsive (móvil + escritorio), accesible, sin errores visuales ni de consola, y **aprobación explícita del cliente**.

---

## FASE 2 — Base de datos (Supabase)

- **Objetivo:** Materializar el esquema definitivo en Supabase con seguridad RLS, Storage y conexión segura desde Next.js.
- **Dependencias:** F0-06 (moneda, campos de envío, roles), F1-03 (contratos alineados).
- **Dependencias npm sugeridas:** `supabase` (CLI como devDependency o `npx supabase`), `zod` para validación.

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F2-01 | Crear proyecto Supabase de desarrollo/pruebas y configurar `.env.local` | Dev B | P0 |
| F2-02 | Revisar y cerrar `docs/DATABASE.md` (decidir `cents` vs `numeric`, roles, campos envío) | Ambos | P0 |
| F2-03 | Escribir primera migración SQL en `supabase/migrations/` (tablas, índices, triggers, `is_admin()`) | Dev B | P0 |
| F2-04 | Configurar y probar políticas RLS en todas las tablas y bucket `product-images` | Dev B | P0 |
| F2-05 | Generar tipos TypeScript (`src/types/database.types.ts`) | Dev B | P0 |
| F2-06 | Configurar clientes Supabase (`src/lib/supabase/client.ts`, `server.ts`, `admin.ts`) y `src/proxy.ts` | Dev B | P0 |
| F2-07 | Cargar datos semilla de prueba (no reales) para validación | Dev B | P1 |

- **Criterios de aceptación:** Migración reproducible, RLS probado contra accesos no autorizados (anon vs. customer vs. admin), tipos generados y conexión verificada desde Server Components.

---

## FASE 3 — Funcionalidades comerciales

- **Objetivo:** Conectar la tienda a datos reales de Supabase y completar el flujo de compra hasta la creación de pedido (previo al cobro real).
- **Dependencias:** Fase 1 aprobada + Fase 2 operativa.
- **Dependencias npm sugeridas:** `zod` (si no se instaló en F2), `react-hook-form` + `@hookform/resolvers` (opcional/justificado para checkout y admin).

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F3-01 | Conectar inicio y catálogo a Supabase con caching selectivo (`use cache` + `cacheTag`) | Dev B / Dev A | P0 |
| F3-02 | Implementar búsqueda, filtros y ordenamiento desde servidor (`searchParams`) | Ambos | P0 |
| F3-03 | Conectar ficha de producto, tonos/variantes, imágenes por tono y stock real | Ambos | P0 |
| F3-04 | Conectar bolsa persistente con revalidación de stock y precios contra servidor | Ambos | P0 |
| F3-05 | Implementar formulario de checkout con validación cliente y servidor | Dev A | P0 |
| F3-06 | Implementar creación de pedido + cálculo de totales server-side + RPC atómica de stock | Dev B | P0 |
| F3-07 | Implementar vista/flujo de consulta de estado de pedido | Ambos | P1 |

- **Criterios de aceptación:** Cero mocks en producción, precios siempre calculados en servidor, manejo correcto de stock agotado y concurrencia básica, flujo completo hasta pedido pendiente.

---

## FASE 4 — Pagos (Culqi)

- **Objetivo:** Integrar Culqi en entorno de pruebas con validación server-side, manejo de errores e idempotencia.
- **Dependencias:** Fase 3 + credenciales sandbox de Culqi + confirmación de métodos de pago habilitados.

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F4-01 | Configurar variables Culqi sandbox y cliente REST server-side (`src/lib/culqi/`) | Dev B | P0 |
| F4-02 | Integrar tokenización/Checkout de Culqi en frontend sin tocar datos de tarjeta en servidor | Dev A | P0 |
| F4-03 | Implementar endpoint/acción para crear y verificar el cargo con monto server-side | Dev B | P0 |
| F4-04 | Implementar webhook `src/app/api/webhooks/culqi/route.ts` con idempotencia (`payment_events`) | Dev B | P0 |
| F4-05 | Manejo de pagos rechazados, pendientes, timeout y reintentos | Ambos | P0 |
| F4-06 | Pruebas completas en sandbox con tarjetas de prueba oficiales de Culqi | Ambos | P0 |

- **Criterios de aceptación:** Ningún dato de tarjeta almacenado, monto inmutable desde el navegador, webhook idempotente probado ante duplicados, estados `paid`/`failed`/`pending` consistentes.

---

## FASE 5 — Panel administrativo

- **Objetivo:** Proveer un panel seguro y usable para la operación diaria de TRENDY.
- **Dependencias:** Fase 2 (Auth/RLS) y Fase 3 (productos/pedidos).

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F5-01 | Login administrativo y protección server-side de `/admin` (sesión + rol) | Dev B | P0 |
| F5-02 | Layout y navegación del panel admin (`src/app/(admin)/admin/layout.tsx`) | Dev A | P1 |
| F5-03 | CRUD de categorías | Ambos | P0 |
| F5-04 | CRUD de productos, variantes/tonos e imágenes (Supabase Storage) | Ambos | P0 |
| F5-05 | Gestión rápida de inventario por variante | Dev B / Dev A | P0 |
| F5-06 | Listado, detalle y actualización de estados de pedidos | Ambos | P0 |

- **Criterios de aceptación:** Usuarios no autenticados o no-admin no pueden acceder ni leer/mutar vía API/RLS; cambios en admin invalidan caché del catálogo (`revalidateTag` / `cacheTag`).

---

## FASE 6 — Pruebas y optimización

- **Objetivo:** Asegurar calidad funcional, seguridad, accesibilidad, rendimiento y SEO antes de lanzar.
- **Dependencias:** Fases 3, 4 y 5 completas.
- **Dependencias npm sugeridas:** `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@playwright/test`.

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F6-01 | Configurar Vitest y pruebas unitarias (cálculos, validaciones, helpers) | Dev B | P0 |
| F6-02 | Configurar Playwright y pruebas E2E de flujos críticos (compra sandbox + bloqueo admin) | Ambos | P0 |
| F6-03 | Auditoría de seguridad (RLS, headers, secretos, idempotencia, precios server-side) | Dev B | P0 |
| F6-04 | Auditoría responsive, accesibilidad y optimización de imágenes/Core Web Vitals | Dev A | P0 |
| F6-05 | SEO técnico (`metadata`, `sitemap.ts`, `robots.ts`, datos estructurados Product) | Dev A | P1 |
| F6-06 | Corrección de defectos encontrados | Ambos | P0 |

- **Criterios de aceptación:** Suite unitaria y E2E crítica en verde, cero errores de consola/TS/ESLint, auditoría de seguridad sin hallazgos altos/críticos.

---

## FASE 7 — Publicación

- **Objetivo:** Desplegar TRENDY en producción de forma segura y controlada.
- **Dependencias:** Fase 6 aprobada + credenciales reales de Culqi y Supabase prod + dominio.

| ID | Tarea | Resp. | Prioridad |
| --- | --- | --- | --- |
| F7-01 | Crear/configurar proyecto Supabase de producción y aplicar migraciones revisadas | Dev B | P0 |
| F7-02 | Configurar proyecto Vercel, variables de entorno prod y entorno Preview separado | Dev B | P0 |
| F7-03 | Configurar dominio personalizado y HTTPS | Dev B | P0 |
| F7-04 | Configurar redirecciones 301 desde URLs antiguas de Shopify (si están disponibles) | Ambos | P1 |
| F7-05 | Activar credenciales live de Culqi y webhook de producción | Dev B | P0 |
| F7-06 | Verificación integral post-lanzamiento (smoke test de compra controlada) | Ambos | P0 |

- **Criterios de aceptación:** Tienda accesible en dominio oficial, pagos y webhooks live verificados, sin variables de prueba en prod, plan de rollback básico definido.
