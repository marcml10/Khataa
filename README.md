# Khataa

Khataa is a frontend-only personal workspace for notes, Markdown writing, interactive mind maps, scheduling, and workspace insights. Built with React 19, TypeScript, Vite, Zustand, Tailwind CSS, CodeMirror 6, and Excalidraw.

## Features

- **Notes & Folder Organization**: Create, edit, schedule, and filter notes across **Personal**, **Workspace**, and **Reading list** folders, with HTML and plain-text export.
- **Markdown Editor**: CodeMirror 6 editor with Markdown formatting commands, keyboard shortcuts, and light/dark editor themes.
- **Mind Maps**: Excalidraw-powered whiteboard editor with scene persistence and PNG thumbnail previews.
- **Command Palette Search**: Instant keyboard-driven note search and quick creation via `Cmd+K` / `Ctrl+K`.
- **Calendar & Dashboard**: Monday-first monthly schedule view for dated notes alongside activity and folder analytics.
- **Session Persistence**: Active navigation, library filters, search queries, composer/whiteboard drafts, calendar state, settings, notes, and mind maps persist across refreshes via `sessionStorage` (`localStorage` additionally stores note draft recovery).

## Project Structure

```text
├── src/
│   ├── App.tsx            # Top-level application state and view orchestration
│   ├── client/
│   │   ├── features/      # Command palette search and feature modules
│   │   ├── lib/           # SessionStorage, map draft, and Markdown command helpers
│   │   ├── shell/         # Application shell, sidebar, and topbar
│   │   └── store/         # Zustand UI store with sessionStorage persistence
│   ├── pages/             # Home, Library, Calendar, Dashboard, Settings, MapEditor, components
│   └── shared/            # Shared Zod contracts, note body codecs, and selectors
└── tests/
    ├── client/            # Client unit and component tests (Vitest + Testing Library)
    ├── e2e/               # Playwright end-to-end tests
    └── shared/            # Shared contract, selector, and note-body tests
```

## Getting Started

```bash
npm install
npm run dev
```

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build client bundle |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest unit/integration suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
