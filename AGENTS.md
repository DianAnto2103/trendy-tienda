<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

---

# Guía de Proyecto — TRENDY

## 1. Contexto general

- **Proyecto:** TRENDY (`trendy-tienda`).
- **Tipo:** Tienda virtual de maquillaje y productos de belleza independiente de Shopify.
- **Estado:** Etapa inicial (Fase 0 — Organización, arquitectura y planificación). Muchos requisitos comerciales y visuales están marcados como `PENDIENTE DE CONFIRMACIÓN`.
- **Regla clave:** Nunca inventes requisitos, precios, políticas comerciales, credenciales ni activos oficiales de marca (logotipo definitivo, colores aprobados). Consulta siempre `docs/` antes de implementar.

## 2. Stack tecnológico

- **Framework:** Next.js `16.5.3` con App Router y Turbopack.
- **Configuración activa relevante en `next.config.ts`:**
  - `cacheComponents: true` (usa la directiva `'use cache'`, `cacheLife`, `cacheTag`; no usar `runtime = 'edge'` ni flags legacy como `experimental.ppr`).
  - `partialPrefetching: true`.
  - `experimental.agentFeedback: true`.
- **Convención Next.js 16 importante:** `middleware.ts` está deprecado; usa `src/proxy.ts` cuando se requiera lógica de request/proxy.
- **React:** `19.3.1`.
- **TypeScript:** `^5` con `strict: true` y alias `@/*` → `./src/*`.
- **Estilos:** Tailwind CSS `4.3.3` vía `@tailwindcss/turbopack` + `tw-animate-css`.
- **UI:** shadcn/ui (estilo `base-nova` sobre `@base-ui/react`, iconos `lucide-react`, helper `cn` desde el paquete `cn` / `@/lib/utils`).
- **Backend / Base de datos (instalado, pendiente de conexión):** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL, Auth, Storage, RLS.
- **Pagos (pendiente):** Culqi (primero entorno de pruebas).
- **Despliegue (pendiente):** Vercel.
- **Calidad:** ESLint `^10` (`eslint-config-next`), TypeScript strict. Planificado: Vitest + Playwright.
- **Gestor de paquetes:** `npm` (NO usar `pnpm`, `yarn` ni `bun` para evitar mezclar lockfiles).

## 3. Estructura de carpetas

### Actual
- `src/app/` — App Router (`layout.tsx`, `globals.css`, `favicon.ico`, `(store)/page.tsx`).
- `src/components/ui/` — Componentes base de shadcn/ui (`button.tsx`).
- `src/lib/` — Utilidades compartidas (`utils.ts`).
- `public/` — Recursos estáticos.
- `docs/` — Documentación centralizada del proyecto.

### Objetivo (crear carpetas solo cuando tengan archivos reales)
- `src/app/(store)/` — Vistas públicas: `/`, `/catalogo`, `/producto/[slug]`, `/bolsa`, `/checkout`, `/pedido/[codigo]` (confirmar).
- `src/app/(admin)/admin/` — Panel administrativo protegido.
- `src/app/api/` — Route Handlers (webhooks Culqi, endpoints seguros).
- `src/components/ui/`, `src/components/layout/`, `src/components/shared/`.
- `src/features/<modulo>/` — `catalog`, `cart`, `checkout`, `orders`, `admin`, `auth`.
- `src/lib/supabase/`, `src/lib/utils/`, `src/lib/validations/`.
- `src/hooks/`, `src/types/`, `src/config/`, `src/styles/`.
- `supabase/migrations/` — Migraciones SQL versionadas.

Detalle completo en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## 4. Convenciones de programación

- **Server Components por defecto.** Agrega `'use client'` únicamente en componentes hoja que requieran estado, eventos del navegador o hooks de cliente.
- **Separación de responsabilidades:** No mezcles consultas a BD, reglas de negocio ni llamadas a Culqi dentro de componentes visuales.
- **Componentes pequeños y reutilizables:** Evita componentes monolíticos y código duplicado.
- **Idioma:**
  - Documentación, textos visibles de UI y descripciones de negocio en español.
  - Identificadores de código, nombres de carpetas técnicas en `src/features/`, `src/components/`, `src/lib/`, `supabase/` y mensajes técnicos consistentes (seguir convención de rutas públicas en español según `docs/ARCHITECTURE.md`: `/catalogo`, `/producto`, `/bolsa`, `/checkout`).
- **Estilos:** Centraliza colores, tipografías, radios y espaciados en tokens CSS (`@theme inline` en `src/app/globals.css`). No abuses de sombras, efectos ni animaciones. Mobile-first y accesible.
- **Tipos:** Prohibido usar `any` sin justificación documentada. Valida entradas externas (formularios, API, webhooks) en cliente y servidor.
- **Next.js docs:** Antes de usar APIs nuevas o modificadas de Next.js 16 (caching, `proxy.ts`, `params`/`searchParams` async, `LayoutProps`/`PageProps`), lee el archivo correspondiente en `node_modules/next/dist/docs/`.

## 5. Reglas de seguridad obligatorias

1. Nunca exponer claves secretas en el frontend (`NEXT_PUBLIC_` solo para claves públicas).
2. Nunca subir `.env.local` ni archivos `.env` con secretos a GitHub.
3. Mantener `.env.example` actualizado sin credenciales reales.
4. Configurar y probar políticas RLS en todas las tablas de Supabase.
5. Validar datos en cliente **y** servidor.
6. No confiar en precios, descuentos, stock ni importes enviados desde el navegador.
7. Calcular subtotales, envíos, descuentos y totales exclusivamente en el servidor.
8. No almacenar datos de tarjetas bancarias (CVV, PAN, expiración).
9. Verificar pagos y webhooks con los mecanismos oficiales de Culqi e implementar idempotencia.
10. Proteger rutas `/admin` y endpoints administrativos con verificación de sesión **y** rol en el servidor.
11. Implementar manejo explícito de errores sin filtrar detalles internos al usuario.
12. Mantener separación estricta entre desarrollo/pruebas y producción.

## 6. Reglas de trabajo para agentes de IA

- Revisa el contexto existente (`docs/` y archivos relacionados) antes de editar.
- Explica brevemente el objetivo de cada cambio.
- No generes archivos vacíos ni carpetas innecesarias.
- No instales dependencias sin justificar su utilidad y confirmar que no exista ya una equivalente.
- No dupliques código ni reemplaces configuraciones funcionales sin justificación.
- No cambies el stack tecnológico sin aprobación.
- No realices `git push`, `git push --force`, despliegues ni operaciones remotas sin autorización explícita.
- No ejecutes migraciones destructivas ni modifiques bases de datos existentes sin autorización.
- Ante un error, diagnostica la causa raíz antes de aplicar un parche.
- Mantén `docs/` actualizado cuando cambien decisiones, arquitectura, esquema de BD o alcance.
- Verifica siempre los cambios (`npx tsc --noEmit`, `npm run lint`, y pruebas cuando existan) antes de declarar una tarea completada.

## 7. Archivos protegidos (no modificar sin autorización)

- Los bloques `nextjs-agent-rules`, `nextjs-agent-upgrade` y `nextjs-agent-feedback` de este `AGENTS.md`.
- `next.config.ts` (flags de Next.js 16 y Turbopack).
- `tsconfig.json`, `eslint.config.mjs`, `components.json`.
- `package.json` y `package-lock.json` (solo con dependencias aprobadas/justificadas).
- Migraciones ya aplicadas en `supabase/migrations/`.
- Historial remoto de Git (`main`).
