# TRENDY — Tienda Virtual de Maquillaje y Belleza

Tienda online de maquillaje y productos de belleza completamente independiente de Shopify, diseñada con una experiencia moderna, minimalista, responsive y preparada para escalar.

> **Estado actual del proyecto:** Fase 0 — Organización, arquitectura y planificación. La tienda y la base de datos aún no están implementadas.

---

## Stack tecnológico

### Configurado actualmente en el repositorio
- **Framework:** Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`, Turbopack)
- **UI Library:** React `19.3.1`
- **Lenguaje:** TypeScript `^5` (`strict: true`)
- **Estilos:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`, `tw-animate-css`)
- **Componentes base:** shadcn/ui (estilo `base-nova` sobre `@base-ui/react`) + `class-variance-authority` + `cn`
- **Iconografía:** Lucide React (`lucide-react`)
- **SDK de backend/BD (instalado, aún sin conectar):** `@supabase/supabase-js`, `@supabase/ssr`
- **Linting:** ESLint `^10` (`eslint-config-next`)
- **Gestor de paquetes:** npm (`package-lock.json`)

### Planificado (por configurar en fases siguientes)
- **Base de datos y servicios:** Supabase (PostgreSQL, Auth, Storage, RLS)
- **Pagos:** Culqi (entorno de pruebas primero, producción al confirmar credenciales)
- **Despliegue:** Vercel
- **Calidad y testing:** Vitest (unitarias), Playwright (E2E)
- **Gestión:** GitHub + GitHub Projects (Kanban)

---

## Requisitos previos

- **Node.js:** versión LTS recomendada (el entorno auditado ejecuta Node `v26.15.0`)
- **npm:** incluido con Node.js (entorno auditado: `11.21.3`)
- **Git**

---

## Instalación y ejecución local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/DianAnto2103/trendy-tienda.git
   cd trendy-tienda
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Copia el archivo de ejemplo y completa los valores cuando estén disponibles (nunca subas `.env.local` al repositorio):
   ```bash
   cp .env.example .env.local
   ```
   En PowerShell:
   ```powershell
   Copy-Item .env.example .env.local
   ```

4. **Iniciar servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000).

---

## Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Next.js con Turbopack. |
| `npm run build` | Compila la aplicación para producción. |
| `npm run start` | Ejecuta la compilación de producción. |
| `npm run lint` | Ejecuta ESLint en todo el proyecto. |
| `npx tsc --noEmit` | Verifica los tipos de TypeScript sin emitir archivos. |

> Los comandos de testing (`test`, `test:e2e`) se agregarán al configurar Vitest y Playwright (ver `docs/ROADMAP.md`).

---

## Variables de entorno

Consulta [.env.example](./.env.example) para ver la lista completa de variables previstas (Supabase y Culqi).  
Reglas clave:
- Nunca expongas claves secretas (`SUPABASE_SERVICE_ROLE_KEY`, `CULQI_SECRET_KEY`, etc.) con prefijo `NEXT_PUBLIC_`.
- Nunca subas archivos `.env.local` ni credenciales reales a GitHub.
- Usa credenciales de **pruebas/sandbox** durante el desarrollo.

---

## Estructura del proyecto

```text
trendy-tienda/
├── src/
│   ├── app/
│   │   ├── (store)/        # Rutas públicas de la tienda (/, /catalogo, /producto, /bolsa, /checkout)
│   │   ├── layout.tsx      # Root Layout
│   │   ├── globals.css     # Tailwind CSS v4 y tokens de tema
│   │   └── favicon.ico
│   ├── components/
│   │   └── ui/             # Componentes base de shadcn/ui (ej. button.tsx)
│   └── lib/
│       └── utils.ts        # Utilidades compartidas (cn)
├── public/                 # Recursos estáticos
├── docs/                   # Documentación centralizada del proyecto
├── AGENTS.md               # Guía y reglas para desarrolladores y agentes IA
├── .env.example            # Plantilla de variables de entorno sin secretos
└── next.config.ts          # Configuración de Next.js 16
```

La estructura objetivo completa (módulos `features/`, `admin/`, `api/`, `supabase/migrations/`, etc.) se documenta en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Documentación del proyecto

- [AGENTS.md](./AGENTS.md) — Reglas, convenciones e instrucciones para agentes IA y colaboradores.
- [docs/PROJECT_BRIEF.md](./docs/PROJECT_BRIEF.md) — Visión, objetivo, alcance y supuestos pendientes.
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Requisitos funcionales, no funcionales y criterios de aceptación.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Arquitectura técnica, módulos y flujos de datos.
- [docs/DATABASE.md](./docs/DATABASE.md) — Propuesta de modelo de datos en Supabase, índices y RLS.
- [docs/WORKFLOW.md](./docs/WORKFLOW.md) — Metodología Kanban, Git, PRs, commits y división entre desarrolladores.
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Plan por fases (0 a 7) con prioridades y dependencias.
- [docs/DECISIONS.md](./docs/DECISIONS.md) — Registro de decisiones técnicas (ADRs) y pendientes.

---

## Cómo contribuir

No trabajes directamente sobre `main`. Crea una rama por funcionalidad, sigue la convención de commits y abre un Pull Request para revisión cruzada.  
Lee [docs/WORKFLOW.md](./docs/WORKFLOW.md) antes de iniciar una nueva tarea.
