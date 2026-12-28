# Registro de Decisiones Técnicas (ADR) — TRENDY

Este documento registra las decisiones arquitectónicas tomadas, las alternativas evaluadas y las decisiones todavía pendientes de confirmación.

---

## 1. Decisiones confirmadas / adoptadas

### ADR-001 — Stack base full-stack con Next.js 16 + App Router + TypeScript strict
- **Estado:** Confirmada.
- **Contexto:** Se requiere una tienda rápida, con buen SEO, independiente de Shopify y con backend seguro para precios, pedidos y pagos.
- **Decisión:** Usar Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1` y TypeScript `strict: true`.
- **Alternativas evaluadas:** SPA tradicional (menor SEO inicial y requiere backend aparte); Shopify Hydrogen (mantiene acoplamiento con Shopify).
- **Consecuencias:** Exige seguir convenciones actuales de Next.js 16 (`src/proxy.ts` en lugar de `middleware.ts`, `'use cache'` explícito).

### ADR-002 — Tailwind CSS v4 + shadcn/ui (`base-nova` / `@base-ui/react`) + Lucide React
- **Estado:** Confirmada (ya instalada en el repositorio).
- **Decisión:** Mantener la configuración actual generada por shadcn/ui v4 (`@base-ui/react`, `cn`, `class-variance-authority`, `lucide-react`) y centralizar tokens visuales en `src/app/globals.css`.
- **Alternativas evaluadas:** Reinstalar shadcn con Radix UI o usar librerías de componentes pesadas (MUI, Chakra). Se descarta porque la base ya está configurada y `@base-ui/react` es ligero y accesible.
- **Consecuencias:** Verificar API de componentes shadcn `base-nova` (prop `render` en lugar de `asChild` cuando aplique).

### ADR-003 — Supabase (PostgreSQL, Auth, Storage, RLS)
- **Estado:** Confirmada (SDKs `@supabase/supabase-js` y `@supabase/ssr` ya instalados).
- **Decisión:** Utilizar Supabase como backend de datos, autenticación, almacenamiento de imágenes y seguridad a nivel de fila (RLS).
- **Alternativas evaluadas:** Base de datos gestionada separada + ORM + Auth propio (mayor carga operativa para un equipo de 2 personas).

### ADR-004 — Culqi como pasarela de pagos
- **Estado:** Confirmada.
- **Decisión:** Integrar Culqi empezando en entorno sandbox, con verificación de pagos server-side y webhooks idempotentes.
- **Consecuencias:** Nunca se almacenan datos de tarjeta; el monto siempre se calcula en servidor.

### ADR-005 — npm como gestor de paquetes único
- **Estado:** Confirmada.
- **Contexto:** El repositorio ya contiene `package-lock.json` generado con `npm`.
- **Decisión:** Mantener `npm` para todo el equipo y CI. No introducir `pnpm-lock.yaml` ni `yarn.lock`.

### ADR-006 — Código fuente bajo `src/`
- **Estado:** Confirmada (aplicada en Fase 0).
- **Contexto:** El proyecto inicial tenía `app/`, `components/` y `lib/` en la raíz; la arquitectura objetivo separa código de aplicación (`src/`) de configuración y documentación en la raíz.
- **Decisión:** Mover `app/`, `components/` y `lib/` dentro de `src/` y actualizar `tsconfig.json` (`@/*` → `./src/*`) y `components.json` (`css: "src/app/globals.css"`).
- **Consecuencias:** Organización más limpia al crecer hacia `features/`, `hooks/`, `types/`, `config/`, `supabase/` y `docs/`.

### ADR-007 — Metodología Kanban + GitHub Projects + rama `main` protegida
- **Estado:** Confirmada.
- **Decisión:** Flujo de ramas `feature/*`, `fix/*`, etc., PR obligatorio con revisión cruzada entre los 2 desarrolladores y Conventional Commits.

---

## 2. Decisiones pendientes (`PENDIENTE DE CONFIRMACIÓN`)

| ID | Tema | Opciones a evaluar | Impacto | Momento límite |
| --- | --- | --- | --- | --- |
| DP-01 | Representación monetaria en BD | Enteros en céntimos (`integer`) *(recomendado)* vs. `numeric(12,2)` | `DATABASE.md`, migraciones, cálculos | Antes de Fase 2 |
| DP-02 | Moneda oficial e impuestos | PEN con IGV incluido vs. desglosado vs. otra moneda | UI, checkout, Culqi, BD | Antes de Fase 2 |
| DP-03 | Modalidad de checkout | Invitado + cuenta opcional *(recomendado)* vs. solo invitado vs. cuenta obligatoria | Auth, `orders`, consulta de pedido | Antes de Fase 2 |
| DP-04 | Descuento / reserva de stock | Al confirmar el pago vs. reserva temporal al crear orden pendiente | RPC de inventario, pedidos abandonados | Antes de Fase 3 |
| DP-05 | Estado global de la bolsa | React Context + `localStorage` vs. Zustand + `localStorage` vs. persistencia en BD | Módulo `features/cart` | Inicio de Fase 1/3 |
| DP-06 | Librería de validación y formularios | `zod` (muy recomendada) + `react-hook-form` vs. validación con Server Actions puras | `features/checkout`, `features/admin` | Inicio de Fase 2/3 |
| DP-07 | Políticas y tarifas de envío | Tarifa plana, por distrito/provincia, gratis desde monto X, recojo en tienda | Checkout y cálculo server-side | Antes de Fase 3 |
| DP-08 | Métodos de pago en Culqi | Tarjetas, Yape, PagoEfectivo, cuotas | UX checkout y manejo de estados asíncronos | Antes de Fase 4 |
| DP-09 | Roles administrativos | Solo `admin` vs. `admin` + `staff` | Políticas RLS y UI de `/admin` | Antes de Fase 2 |
| DP-10 | Proveedor de correo transaccional | Resend, Brevo, Postmark, etc. (o sin correos en MVP) | Confirmación de pedidos y notificaciones | Fase 3–5 |
| DP-11 | Identidad visual definitiva | Logotipo, paleta de marca y tipografías oficiales | `globals.css`, `layout.tsx`, `public/logo/` | Fase 1 |
| DP-12 | Redirecciones desde Shopify | Mapa de URLs antiguas para redirects 301 | `next.config.ts` / `proxy.ts`, SEO | Fase 7 |
