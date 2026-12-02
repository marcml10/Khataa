# Khataa

Khataa is a full-stack personal workspace for notes, Markdown writing, interactive mind maps, scheduling, and workspace insights. Built with React 19, TypeScript, and Vite on the client, and Hono, Drizzle ORM, Neon Postgres, and Clerk authentication on Cloudflare Workers.

## Features

- **Notes & Folder Organization**: Create, edit, schedule, and filter notes across **Personal**, **Workspace**, and **Reading list** folders, with HTML and plain-text export.
- **Markdown Editor**: CodeMirror 6 editor with Markdown formatting commands, keyboard shortcuts, and light/dark editor themes.
- **Mind Maps**: Excalidraw-powered whiteboard editor with scene persistence and PNG thumbnail previews.
- **Command Palette Search**: Instant keyboard-driven note search and quick creation via `Cmd+K` / `Ctrl+K`.
- **Calendar & Dashboard**: Monday-first monthly schedule view for dated notes alongside activity and folder analytics.
- **Refresh-Safe Session Persistence**:
  - Active navigation, library filters, search queries, composer/whiteboard drafts, calendar state, settings drafts, auth gate mode, and local fallback data persist across browser refreshes via `sessionStorage`.
  - Note drafts additionally auto-save to `localStorage` for cross-session recovery.
- **Dual Mode Support**: Runs against the authenticated Hono + Neon Postgres API when Clerk keys are configured, or falls back to local browser state when unconfigured.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Zustand, TanStack React Query, Tailwind CSS, CodeMirror 6, Excalidraw
- **Backend**: Hono, Cloudflare Workers (`wrangler`), `@hono/zod-validator`, Zod
- **Database**: Neon Postgres (`@neondatabase/serverless`), Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Authentication**: Clerk (`@clerk/react`, `@hono/clerk-auth`)
- **Testing & Quality**: Vitest, Testing Library, jsdom, Playwright, ESLint

## Project Structure

```text
├── drizzle/               # Drizzle SQL migrations and metadata
├── src/
│   ├── App.tsx            # Top-level application state and view orchestration
│   ├── client/
│   │   ├── api/           # Typed Hono RPC client
│   │   ├── features/      # Command palette search and feature modules
│   │   ├── lib/           # SessionStorage, map draft, and Markdown command helpers
│   │   ├── providers/     # Clerk, React Query, and auth gate providers
│   │   ├── queries/       # TanStack Query hooks and cache keys
│   │   ├── shell/         # Application shell, sidebar, and topbar
│   │   └── store/         # Zustand UI store with sessionStorage persistence
│   ├── pages/             # Home, Library, Calendar, Dashboard, Settings, MapEditor, components
│   ├── server/            # Hono app, Clerk auth middleware, Drizzle schema/store, API routes
│   └── shared/            # Shared Zod contracts, note body codecs, and selectors
└── tests/
    ├── client/            # Client unit and component tests (Vitest + Testing Library)
    ├── e2e/               # Playwright end-to-end tests
    ├── server/            # Hono API and health tests
    └── shared/            # Shared contract, selector, and note-body tests
```

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- A [Neon](https://neon.tech/) Postgres database and a [Clerk](https://clerk.com/) application (optional if running in local-only fallback mode without `VITE_CLERK_PUBLISHABLE_KEY`)

### Installation

```bash
npm install
```

### Environment Variables

Configure `.env` (see `.env.example` for the expected variable names):

- `DATABASE_URL` — Neon Postgres connection string
- `CLERK_SECRET_KEY` — Clerk backend secret key
- `CLERK_PUBLISHABLE_KEY` — Clerk publishable key for server middleware
- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key exposed to the Vite client (leave unset to run in local-only fallback mode)

### Database Setup

```bash
npm run db:push
```

Or generate and run migrations explicitly:

```bash
npm run db:generate
npm run db:migrate
```

### Development

```bash
npm run dev
```

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with Cloudflare Workers integration |
| `npm run build` | Type-check (`tsc -b`) and build client + worker bundles |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest unit/integration suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run cf:typegen` | Generate Cloudflare Worker binding types |
| `npm run cf:check` | Validate Wrangler deployment via dry-run |
| `npm run db:generate` | Generate Drizzle migrations |
| `npm run db:push` | Push Drizzle schema directly to the database |
| `npm run db:migrate` | Apply Drizzle migrations |

## Deployment

Deployment targets Cloudflare Workers using `wrangler.jsonc` with `src/server/index.ts` as the worker entry point and `single-page-application` asset handling.

```bash
npm run build
npm run cf:check
```
