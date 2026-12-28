# Metodología de Trabajo y Colaboración — TRENDY

Este documento define cómo colaboran los dos desarrolladores, cómo se gestiona Git/GitHub y cómo se organiza **GitHub Projects**.

---

## 1. Metodología

**Kanban ligero con entregas semanales** (revisión breve al cierre de cada semana para priorizar la siguiente y confirmar bloqueos o respuestas del cliente).

### Estados del tablero
1. **Backlog** — Tareas identificadas para fases futuras o bloqueadas por definiciones pendientes.
2. **To Do** — Tareas listas para iniciar (con criterios claros y sin bloqueos).
3. **In Progress** — Tareas en desarrollo activo (límite sugerido: 1–2 por persona).
4. **In Review** — Pull Request abierto esperando revisión cruzada y validación.
5. **Done** — Fusionado en `main`, verificado (`lint`, `tsc`, pruebas aplicables) y documentación actualizada.

### Plantilla obligatoria de cada tarea (GitHub Issue)
- **Nombre:** verbo + objeto claro (ej. `Implementar selector de tonos en ficha de producto`).
- **Descripción:** contexto y alcance breve.
- **Responsable:** Dev A, Dev B o Ambos.
- **Prioridad:** `P0 (Crítica)` / `P1 (Alta)` / `P2 (Media)` / `P3 (Baja)`.
- **Estado:** columna actual del Kanban.
- **Dependencias:** issues o confirmaciones externas requeridas.
- **Criterios de aceptación:** lista verificable para considerar la tarea terminada.

---

## 2. Organización recomendada de GitHub Projects

Crear un proyecto de tipo **Board** vinculado al repositorio `DianAnto2103/trendy-tienda`:

- **Columnas:** `Backlog` | `To Do` | `In Progress` | `In Review` | `Done`.
- **Campos personalizados:**
  - `Fase` (Single select: `F0` a `F7`)
  - `Prioridad` (Single select: `P0`, `P1`, `P2`, `P3`)
  - `Área` (Single select: `Frontend/UX`, `Backend/Infra`, `Full-Stack`, `Docs`, `QA`)
  - `Bloqueado por negocio` (Single select: `Sí` / `No`)
- **Etiquetas (Labels) sugeridas:** `phase-0`..`phase-7`, `frontend`, `backend`, `database`, `payments`, `admin`, `docs`, `bug`, `blocked-client`.
- **Vistas recomendadas:**
  1. *Tablero Kanban* (flujo diario).
  2. *Por responsable* (carga equilibrada entre Dev A y Dev B).
  3. *Por fase / Roadmap* (progreso global F0–F7).
- **Automatizaciones nativas:** mover a `In Review` al abrir PR vinculado (`Closes #N`) y a `Done` al fusionar el PR en `main`.

---

## 3. Distribución flexible entre dos desarrolladores

### Desarrollador A — Frontend y experiencia de usuario
- Identidad visual y sistema de diseño (`globals.css`, tokens, tipografía).
- Componentes reutilizables (`src/components/ui`, `layout`, `shared`).
- Página de inicio, catálogo, filtros UI, ficha de producto y selector de tonos.
- Bolsa de compras (interfaz y estado cliente).
- Responsive, mobile-first, accesibilidad y SEO de vistas.
- Integración visual con los servicios/contratos definidos junto a Dev B.

### Desarrollador B — Backend e infraestructura
- Proyecto Supabase, modelo de datos definitivo y migraciones (`supabase/migrations/`).
- Políticas RLS, Storage y funciones RPC (control de stock atómico).
- Consultas server-side, autenticación y protección de rutas (`src/proxy.ts` + guards).
- Gestión de pedidos, validaciones de servidor e idempotencia.
- Integración con Culqi (sandbox → producción) y webhooks.
- Base técnica del panel administrativo y despliegue en Vercel.

> Ambos pueden revisar, opinar y apoyar tareas del otro. Ningún área es un silo cerrado.

### Contratos compartidos para evitar bloqueos y conflictos
- Definir juntos los tipos de `src/types/` y esquemas de validación antes de desarrollar UI y API en paralelo.
- Mientras Supabase no esté listo (Fase 1), Dev A puede trabajar contra **mocks tipados con la misma interfaz** que entregará Dev B en Fase 2/3.
- Avisar antes de tocar archivos compartidos: `package.json`, `next.config.ts`, `tsconfig.json`, `src/app/layout.tsx`, `src/app/globals.css`, `src/types/*`.

---

## 4. Flujo de Git y ramas

### Reglas obligatorias
- **Nunca** trabajar ni hacer push directamente a `main`.
- **Nunca** usar `git push --force` ni reescribir el historial remoto.
- Crear siempre una rama nueva a partir de `main` actualizado (`git pull origin main`).
- Eliminar la rama remota/local una vez fusionado el PR.
- En GitHub (Settings → Branches), habilitar protección de `main` exigiendo PR y 1 aprobación (cuando sea posible con el plan del repo).

### Nomenclatura de ramas
Formato: `<tipo>/<descripcion-corta-en-kebab-case>`

| Prefijo | Uso | Ejemplo |
| --- | --- | --- |
| `feature/` | Nueva funcionalidad | `feature/home-page`, `feature/product-catalog`, `feature/supabase-schema`, `feature/culqi-integration` |
| `fix/` | Corrección de errores | `fix/cart-calculation`, `fix/variant-stock-check` |
| `docs/` | Documentación | `docs/update-database-schema` |
| `chore/` | Configuración, tooling, deps | `chore/setup-vitest` |
| `refactor/` | Mejora interna sin cambiar comportamiento | `refactor/catalog-queries` |

---

## 5. Convención de commits

Usar **Conventional Commits**:

```text
<tipo>(<alcance opcional>): <descripción breve en imperativo>
```

Ejemplos:
- `feat(catalog): agregar filtro por categoría y disponibilidad`
- `feat(db): definir migración inicial de productos y variantes`
- `fix(cart): corregir cálculo de subtotal al eliminar variante`
- `docs(workflow): actualizar tablero de fase 1`
- `chore(deps): instalar zod para validación compartida`
- `test(checkout): añadir pruebas unitarias de cálculo de totales`

---

## 6. Pull Requests y Code Review

### Antes de abrir PR
- [ ] Rama actualizada respecto a `main` sin conflictos.
- [ ] `npx tsc --noEmit` sin errores.
- [ ] `npm run lint` sin errores.
- [ ] `npm run build` exitoso (en cambios de rutas, config o Server/Client boundaries).
- [ ] Sin `.env.local`, claves secretas, `console.log` de depuración ni archivos temporales.
- [ ] Documentación actualizada si cambió arquitectura, BD o alcance.

### Checklist del revisor
- ¿Cumple los criterios de aceptación de la tarea?
- ¿Respeta Server Components por defecto y reglas de seguridad (RLS, precios en servidor)?
- ¿El código es claro, modular y sin duplicación?
- ¿Hay pruebas o verificación manual descrita (capturas si es UI)?
