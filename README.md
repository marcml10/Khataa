# Khataa

Khataa is a laptop-focused, frontend-only private thinking studio uniting Markdown notes with live auto-generated mindmaps, standalone Excalidraw canvases, and client-side AES-256-GCM encrypted journaling. Designed from [DESIGN.md](./DESIGN.md) (`Encrypted MindMap Journal UI`).

## Features

- **Home Studio**: Hero quick actions, module cards (`Notes & Auto-Maps`, `Excalidraw Mindmaps`, `Encrypted Journal`), recent notes, and vault status summary.
- **Notes Workspace**: Split rail with tag filters, Plate (React 19 + Markdown) rich editor, and switchable live auto-generated **Excalidraw Map** preview tab.
- **Mindmaps Canvas**: 3-pane workspace with grouped map rail (`Standalone Excalidraw` / `Synced from Notes`), lazy-loaded Excalidraw stage, PNG snapshot export, and node inspector.
- **Encrypted Journal**: Client-side **Web Crypto API** (`PBKDF2-SHA256` + `AES-256-GCM`) lock/unlock workflow with Plate editor for unlocked reflections, isolated from search and mindmaps.
- **Vault & Lock Gate**: Active key fingerprint rotation, inactivity timer settings, recovery verification, JSON snapshot export, purge-keys confirmation, and full-screen lock gate (`Sign in`, `Create vault`, `Unlock`).
- **Native View Transitions**: React 19 `<ViewTransition>` animations respecting `prefers-reduced-motion`.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build client bundle |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest unit/component test suite |
| `npm run test:e2e` | Run Playwright end-to-end tests |
