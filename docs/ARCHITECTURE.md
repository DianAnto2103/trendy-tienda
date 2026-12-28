# Arquitectura del Sistema — TRENDY

> **Estado:** Arquitectura base definida en Fase 0. No se han creado módulos vacíos; las carpetas se materializan conforme inicia cada fase.

---

## 1. Visión general

TRENDY sigue una arquitectura **monolito modular full-stack** sobre **Next.js 16 (App Router)**, usando **Supabase** como plataforma de datos/autenticación/almacenamiento y **Culqi** como pasarela de pagos externa.

```mermaid
flowchart LR
    Cliente["Cliente (Navegador / Móvil)"]
    Admin["Administrador"]
    Vercel["Next.js 16 App Router (Vercel)"]
    Store["Módulo Tienda (store)"]
    AdminUI["Módulo Admin (admin)"]
    API["Route Handlers y Server Actions"]
    Supabase["Supabase (PostgreSQL + RLS + Auth + Storage)"]
    Culqi["Culqi API / Checkout / Webhooks"]

    Cliente --> Store
    Admin --> AdminUI
    Store --> API
    AdminUI --> API
    Store -->|"Lectura pública controlada"| Supabase
    API -->|"Consultas, Auth, Transacciones"| Supabase
    API <-->|"Cargos / Verificación / Webhooks"| Culqi
    Cliente -->|"Tokenización segura"| Culqi
```

---

## 2. Consideraciones específicas de Next.js 16

El proyecto usa Next.js **`16.5.3`** con características modernas ya habilitadas en `next.config.ts`:

- **`cacheComponents: true` y `partialPrefetching: true`:**
  - La obtención de datos es dinámica por defecto.
  - Se cachea explícitamente con la directiva `'use cache'`, `cacheLife` y `cacheTag` en catálogo/categorías públicas (NO en carrito, checkout, sesión ni datos sensibles).
  - No utilizar exports `runtime = 'edge'` ni `runtime = 'nodejs'` ni flags legacy como `experimental.ppr`.
  - Navegación con React `<Activity>` preserva estado de componentes ocultos recientemente (considerar al probar diálogos/dropdowns).
- **`src/proxy.ts` en lugar de `middleware.ts`:** En Next.js 16 la convención `middleware` está deprecada y fue renombrada a `proxy`. Se usará para refresco de cookies de sesión de Supabase / redirecciones básicas cuando se implemente Auth. La autorización real **siempre** se vuelve a verificar en Server Components, Server Actions y Route Handlers.
- **Server Components por defecto:** Todo el layout, catálogo, fichas de producto y páginas SSR son Server Components; solo las islas interactivas (selector de tonos, bolsa, filtros interactivos, checkout, formularios) usan `'use client'`.
- **Route Handlers vs. Server Actions:**
  - **Server Actions:** mutaciones internas de UI (ej. CRUD de productos en admin, actualización de estados de pedido).
  - **Route Handlers (`src/app/api/`):** webhooks externos (Culqi), endpoints HTTP públicos/externos y flujos que requieren control explícito de status codes y headers.

---

## 3. Estructura de carpetas

### A. Estructura actual (Fase 0)

```text
trendy-tienda/
├── src/
│   ├── app/
│   │   ├── (store)/
│   │   │   └── page.tsx        # Página inicial temporal (create-next-app)
│   │   ├── favicon.ico
│   │   ├── globals.css         # Tailwind CSS v4 + variables de tema
│   │   └── layout.tsx          # Root Layout
│   ├── components/
│   │   └── ui/
│   │       └── button.tsx      # Primer componente shadcn/ui (base-nova)
│   └── lib/
│       └── utils.ts            # Re-export de cn
├── public/                     # Assets por defecto (pendiente limpiar/reemplazar)
├── docs/                       # Documentación centralizada
├── .env.example                # Plantilla de variables sin secretos
├── AGENTS.md                   # Reglas para agentes y equipo
├── components.json             # Configuración de shadcn/ui
├── eslint.config.mjs           # Configuración de ESLint 10
├── next.config.ts              # Configuración de Next.js 16
├── package.json
├── package-lock.json
├── README.md
└── tsconfig.json               # strict: true, alias @/* -> ./src/*
```

### B. Estructura objetivo (a crear progresivamente por fases)

```text
src/
├── app/
│   ├── (store)/
│   │   ├── layout.tsx          # Header, Footer, proveedor de bolsa (Fase 1)
│   │   ├── page.tsx            # Inicio
│   │   ├── catalogo/           # Listado, categorías, búsqueda y filtros
│   │   ├── producto/[slug]/    # Ficha de producto y tonos/variantes
│   │   ├── bolsa/              # Bolsa de compras
│   │   ├── checkout/           # Datos de envío y pago
│   │   └── pedido/[codigo]/    # Consulta de estado (sujeto a confirmación)
│   ├── (admin)/
│   │   └── admin/              # Panel administrativo protegido
│   └── api/
│       ├── checkout/           # Creación/validación de orden y cargo (Fase 4)
│       └── webhooks/culqi/     # Webhook idempotente de Culqi (Fase 4)
├── components/
│   ├── ui/                     # Primitivos shadcn/ui (sin lógica de negocio)
│   ├── layout/                 # Header, Navbar, Footer, MobileDrawer
│   └── shared/                 # Componentes transversales (PriceTag, EmptyState, etc.)
├── features/
│   ├── catalog/                # components/, queries/, schemas/, types/
│   ├── cart/                   # components/, context/o store/, utils/, types/
│   ├── checkout/               # components/, actions/, schemas/, types/
│   ├── orders/                 # components/, queries/, actions/, types/
│   ├── admin/                  # components/, actions/, queries/, schemas/
│   └── auth/                   # components/, actions/, queries/, guards/
├── lib/
│   ├── supabase/               # client.ts (browser), server.ts (SSR), admin.ts (service role solo servidor)
│   ├── culqi/                  # Cliente REST server-side y verificación (Fase 4)
│   ├── utils/                  # Formateo de moneda, fechas, slugs
│   └── validations/            # Esquemas compartidos base
├── hooks/                      # Hooks reutilizables de cliente
├── types/                      # Tipos globales y tipos generados de Supabase (database.types.ts)
├── config/                     # Constantes de sitio, navegación, env validadas
├── styles/                     # Estilos modulares adicionales si fueran necesarios
└── proxy.ts                    # Proxy de Next.js 16 (refresco sesión / redirecciones)

public/
├── images/
├── icons/
└── logo/

supabase/
└── migrations/                 # Migraciones SQL versionadas (no destructivas)

docs/                           # Documentación viva
```

---

## 4. Responsabilidad de cada módulo

| Módulo | Responsabilidad |
| --- | --- |
| `src/app/(store)/` | Rutas, layouts, `loading.tsx`, `error.tsx`, `not-found.tsx` y `metadata` SEO de la tienda pública. |
| `src/app/(admin)/admin/` | Rutas protegidas del panel administrativo; valida sesión y rol en el servidor. |
| `src/app/api/` | Route Handlers para webhooks externos (Culqi) e integraciones HTTP explícitas. |
| `src/components/ui/` | Componentes base de shadcn/ui reutilizables y agnósticos del dominio. |
| `src/components/layout/` | Estructura compartida de navegación, encabezado, pie de página y menús. |
| `src/components/shared/` | Piezas transversales usadas por múltiples features. |
| `src/features/*` | Lógica, UI, validaciones, acciones y consultas agrupadas por dominio funcional. |
| `src/lib/supabase/` | Factories de cliente Supabase para navegador, servidor (cookies SSR) y privilegios elevados (solo servidor). |
| `src/lib/culqi/` | Comunicación exclusiva server-side con la API de Culqi y validación de webhooks. |
| `src/types/` | Contratos compartidos y tipos autogenerados desde PostgreSQL. |
| `supabase/migrations/` | Fuente única de verdad del esquema SQL, índices, funciones RPC y políticas RLS. |

---

## 5. Flujo general de datos críticos

### 5.1 Flujo de catálogo público
```mermaid
sequenceDiagram
    participant U as Cliente
    participant RSC as Next.js Server Component
    participant DB as Supabase (RLS anon)

    U->>RSC: GET /catalogo?categoria=labiales
    RSC->>DB: Consulta productos/variantes/imágenes activos
    DB-->>RSC: Datos públicos filtrados por RLS
    RSC-->>U: HTML renderizado + islas interactivas mínimas
```

### 5.2 Flujo de compra y pago con Culqi (Fase 3–4)
```mermaid
sequenceDiagram
    participant C as Cliente
    participant S as Next.js Server (API / Action)
    participant DB as Supabase (PostgreSQL)
    participant Q as Culqi

    C->>Q: Tokeniza medio de pago (sin pasar tarjeta por nuestro server)
    Q-->>C: Token / ID temporal
    C->>S: Envía ítems (variantId, qty), datos de envío y token
    S->>DB: Lee precios reales, stock y calcula subtotal/envío/total
    S->>DB: Crea orden pendiente + valida stock (transacción/RPC)
    S->>Q: Crea cargo/orden con monto calculado en servidor
    Q-->>S: Respuesta de transacción
    S->>DB: Actualiza estado (o espera webhook si es asíncrono)
    Q->>S: Webhook de confirmación
    S->>DB: Verifica firma/estado, registra payment_events (idempotencia) y confirma pedido
    S-->>C: Confirmación y código de pedido
```

> **Principio inviolable:** El navegador jamás define precios, descuentos ni el monto final cobrado.

---

## 6. Sistema de diseño y estilos

- Centralizado en `src/app/globals.css` mediante Tailwind CSS v4 (`@theme inline`) y variables CSS en `:root`.
- Los tokens definitivos (colores de marca, tipografía principal/display, radios, espaciados) están `PENDIENTE DE CONFIRMACIÓN` hasta validar la identidad visual en Fase 1.
- **Hallazgo detectado en Fase 0:** `src/app/globals.css` define `--font-sans: var(--font-sans);` mientras `src/app/layout.tsx` expone `--font-geist-sans`. Corregir en Fase 1 al definir la tipografía real de TRENDY.

---

## 7. Estrategia de seguridad y entornos

- **Tres entornos:** `local` (desarrollo), `preview/staging` (Vercel Preview + Supabase pruebas + Culqi sandbox), `production` (Vercel Prod + Supabase prod + Culqi live).
- **Clientes Supabase separados:**
  - `browser` (usa `NEXT_PUBLIC_SUPABASE_ANON_KEY`, sujeto a RLS).
  - `server` (usa cookies SSR + anon key, sujeto a RLS con identidad de usuario).
  - `admin/service` (usa `SUPABASE_SERVICE_ROLE_KEY`, **solo** en servidor para operaciones estrictas como webhooks de Culqi o tareas verificadas; jamás importable desde Client Components).
- **Validación:** Doble capa (cliente para UX, servidor como frontera de seguridad).
- **Pruebas:** ESLint + `tsc --noEmit` en cada cambio; Vitest (lógica de negocio: cálculo de carrito, totales, validaciones, idempotencia) y Playwright (flujos críticos: explorar → variante → bolsa → checkout sandbox → admin) a partir de las fases correspondientes.
