---
name: "Khataa — Private Thinking Studio"
source: "Stitch MCP — projects/4968287674924622741 (Encrypted MindMap Journal UI)"
design_system: "Khataa — Design System (assets/canvas_node_node_15598676229073629866)"
description: "Calm, structured light-mode design system for Khataa, uniting Excalidraw mindmaps, linear notes, and client-side encrypted journaling."
---

# Khataa — Design System (`DESIGN.md`)

## 1. Overview

Khataa is a private-first thinking studio for capturing linear notes, mapping non-linear ideas visually with Excalidraw, and sealing personal reflections behind client-side encryption.

Visual language: **high-key comic-paper white** (`#FFFFFF` / `#F8F5FF`) paired with **electric cobalt** (`#004BE3`) for primary actions & active navigation, **pop crimson** (`#B90035` / `#FFC2C5`) for encryption badges & vault locks, and **comic tangerine** (`#FF9735` / `#8C4A00`) for mindmap highlights & category tags. Hierarchy uses tonal surface steps, crisp `1px`–`2px` borders, and a uniform `8px` corner radius.

> **Source note:** Stitch's prose mentioned `#FFF0EF` for `surface-container-low`; canonical YAML/Tailwind tokens across all 6 screens use `#F2EFFF`. Use `#F2EFFF`.

---

## 2. Design Tokens

### Colors

```yaml
colors:
  primary: "#004BE3"                  # Primary actions, active nav, root mindmap node
  on-primary: "#F2F1FF"
  primary-container: "#819BFF"        # Hover/soft primary fill
  on-primary-container: "#001B61"

  secondary: "#B90035"                # Encryption status, vault locks, crimson badges
  on-secondary: "#FFEFEF"
  secondary-container: "#FFC2C5"      # Encrypted badge pill background
  on-secondary-container: "#930028"

  tertiary: "#8C4A00"                 # Tangerine ink / border accent
  on-tertiary: "#FFF0E7"
  tertiary-container: "#FF9735"       # Mindmap branches, category highlights
  on-tertiary-container: "#4D2600"

  error: "#B41340"
  on-error: "#FFEFEF"
  error-container: "#FFDADC"          # Danger zone card background (Purge keys)
  on-error-container: "#510017"

  background: "#F8F5FF"
  on-background: "#2A2B51"
  surface: "#F8F5FF"
  surface-dim: "#D1D0FF"
  surface-bright: "#F8F5FF"
  surface-container-lowest: "#FFFFFF" # Cards, editor stage, modals, header
  surface-container-low: "#F2EFFF"    # Sidebars, rails, locked journal panel
  surface-container: "#E8E6FF"        # Tab track, interactive hover
  surface-container-high: "#E1E0FF"   # Numeric badges
  surface-container-highest: "#DBD9FF"# Disabled button fill
  surface-variant: "#DBD9FF"
  on-surface: "#2A2B51"
  on-surface-variant: "#575881"

  outline: "#72739E"
  outline-variant: "#A9A9D7"          # 1px hairline borders

  inverse-surface: "#08082F"
  inverse-on-surface: "#9999C6"
  inverse-primary: "#6889FF"
```

### Typography

Google Fonts & Icons:
- `Red Hat Display` (`600;700`) — `display`, `headline`
- `Instrument Sans` (`400;500;600`) — `title`, `body`, `label`
- `Red Hat Mono` (`500`) — `mono` (`tabular-nums` for dates, counts, ciphers, key fingerprints)
- `Material Symbols Outlined` (`wght 100..700`, `FILL 0..1`) — UI icons

```yaml
typography:
  display-lg:        { fontFamily: "Red Hat Display", fontSize: "36px", fontWeight: 700, lineHeight: "44px", letterSpacing: "-0.5px" }
  display-lg-mobile: { fontFamily: "Red Hat Display", fontSize: "28px", fontWeight: 700, lineHeight: "34px", letterSpacing: "-0.25px" }
  headline-lg:       { fontFamily: "Red Hat Display", fontSize: "26px", fontWeight: 600, lineHeight: "32px", letterSpacing: "-0.25px" }
  headline-md:       { fontFamily: "Red Hat Display", fontSize: "20px", fontWeight: 600, lineHeight: "26px", letterSpacing: "-0.1px" }
  title-md:          { fontFamily: "Instrument Sans", fontSize: "16px", fontWeight: 600, lineHeight: "22px", letterSpacing: "0px" }
  body-lg:           { fontFamily: "Instrument Sans", fontSize: "16px", fontWeight: 400, lineHeight: "26px", letterSpacing: "0px" }
  body-md:           { fontFamily: "Instrument Sans", fontSize: "14px", fontWeight: 400, lineHeight: "22px", letterSpacing: "0px" }
  label-lg:          { fontFamily: "Instrument Sans", fontSize: "14px", fontWeight: 600, lineHeight: "20px", letterSpacing: "0.1px" }
  label-sm:          { fontFamily: "Instrument Sans", fontSize: "12px", fontWeight: 500, lineHeight: "16px", letterSpacing: "0.2px" }
  mono-sm:           { fontFamily: "Red Hat Mono",    fontSize: "12px", fontWeight: 500, lineHeight: "16px", letterSpacing: "0px" }
```

### Spacing, Radius, Motion

```yaml
spacing:
  gutter-xs: "4px"
  gutter-sm: "8px"
  gutter-md: "16px"
  gutter-lg: "24px"
  gutter-xl: "32px"
  section: "48px"
  page-margin: "24px"

rounded:
  sm: "4px"
  DEFAULT: "8px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"

motion:
  state-change:  { duration: "120ms", delay: "0ms", timingFunction: "ease-out" }
  surface-enter: { duration: "220ms", delay: "0ms", timingFunction: "cubic-bezier(0.2, 0, 0, 1)" }
  surface-exit:  { duration: "150ms", delay: "0ms", timingFunction: "cubic-bezier(0.3, 0, 1, 1)" }
```

### Elevation & Depth
- Rely on **tonal surface steps + hairline `1px` borders** (`border-outline-variant`).
- **Semantic `2px` accent borders** highlight key interactive focal cards:
  - Primary / Notes / Root node / Auth card: `border-2 border-primary`
  - Tertiary / Excalidraw Mindmaps / Secondary branch: `border-2 border-tertiary`
  - Secondary / Encrypted Journal / Locked node: `border-2 border-secondary`
- Main editor & active nodes: `#FFFFFF` (`surface-container-lowest`). Sidebars & rails: `#F2EFFF` (`surface-container-low`). Hover step: `#E8E6FF` (`surface-container`).

---

## 3. Global App Shell

Desktop viewport (`1280px+`) uses **Top Mode Switcher + Split Workspace** (no left global sidebar):

- **Top Header (`56px` height):** `bg-surface-container-lowest border-b border-outline-variant px-6 py-2 flex items-center gap-4`
  - Left: Brand mark (`Khataa`)
  - Center: Mode switcher `<nav aria-label="Workspace modes">` with 5 tabs:
    - `Home` (`home`)
    - `Notes` (`description`)
    - `Mindmaps` (`account_tree`)
    - `Journal` (`lock`)
    - `Vault` (`shield`)
  - Right: Vault status indicator (`verified_user` + `Vault unlocked`) and quick-lock button (`lock` + `Lock vault`)
- **Workspace Split:**
  - Contextual left rail (`w-64` / `w-72` / `w-80`, `bg-surface-container-low border-r border-outline-variant p-4 flex flex-col gap-4`)
  - Fluid main stage (`flex-1`), writing width bounded to `max-w-prose` (`65ch`) or `max-w-4xl` where appropriate
  - Optional right inspector rail (`w-72`, `bg-surface-container-low border-l border-outline-variant`) on Mindmap Canvas

---

## 4. Screens & Layouts

### 4.1 Home (`node_6801187264388709797`, `1280×1024`)
- **Hero Card:** `rounded bg-surface-container-lowest border-2 border-primary p-6 flex flex-wrap gap-6`
  - Eyebrow: `Private Thinking Studio`
  - `h1`: `Welcome back to Khataa`
  - Copy: *"Write notes that auto-draw into Excalidraw maps, sketch standalone diagrams, and keep personal journals encrypted."*
  - CTAs: Primary `Write a note` (`edit_note`), Secondary `New Excalidraw map` (`account_tree`)
- **3-Column Workspace Cards (`grid grid-cols-3 gap-6`):**
  1. `Notes & Auto-Maps` — `border-2 border-primary`, mono badge `14 notes`, action `Open Notes` (`arrow_forward`)
  2. `Excalidraw Mindmaps` — `border-2 border-tertiary`, mono badge `4 canvases`, action `Open Mindmaps` (`arrow_forward`)
  3. `Encrypted Journal` — `border-2 border-secondary`, mono badge `AES-256-GCM`, action `Open Journal` (`arrow_forward`)
- **Lower Grid (`grid grid-cols-3 gap-6`):**
  - `Recent notes` (header link `View all 14`): note rows with title, excerpt + Excalidraw node count, mono date (`2026-12-25`)
  - `Private vault` card: `Encrypted` status pill, Argon2id/auto-lock summary (`15 minutes`), latest entry timestamp (`2026-12-25 · 21:40`), link `Vault settings` (`shield`)

### 4.2 Notes Workspace (`node_15781848883360773412`, `1280×1024`)
- **Left Rail (`w-72`):**
  - Header `All notes` + primary `New note` (`add`)
  - Search input (`Filter notes or #tags...`, `search` icon)
  - Filter tag pills: `All (14)`, `Cognitive`, `Acoustics`, `Fieldwork`
  - Note list items: title, excerpt snippet, mono date, tag chip (`Synced map`, `#acoustics`, `#cognitive`, `#fieldwork`)
- **Main Stage (`flex-1 bg-surface-container-lowest`):**
  - View mode switcher (`role="tablist" aria-label="Note view mode"`): `Note` (`description`) | `Excalidraw Map` (`account_tree` + numeric badge `4`)
  - Metadata strip: mono timestamp (`2026-12-25 · 14:20`), tag chip, live-sync badge (`sync` `Excalidraw live sync`), action `Open in Mindmaps` (`open_in_full`)
  - **`#panel-note` (`max-w-4xl p-8`):** structured prose editor (`H1 · NOTE TITLE`, body paragraphs, blockquote `Visual recall cue`, `h2` subheadings, bullet lists)
  - **`#panel-mindmap` (`bg-surface p-6`):** live Excalidraw preview canvas with drawing toolbar (`Select`, `Hand pan`, `Rectangle`, `Arrow`, `Freehand`, `Text`, `Eraser`)

### 4.3 Mindmap Canvas (`node_6967590489298840415`, `1280×1024`)
- **Left Rail (`w-64`):**
  - Header `Mindmaps` + `New map` (`add`)
  - Two grouped lists:
    - `Standalone Excalidraw` (e.g., `Thesis Concept Map — 6 nodes · Standalone`, `Q1 Reading Synthesis — 9 nodes · Standalone`)
    - `Synced from Notes` (e.g., `Spatial Memory & Retrieval — 4 nodes · Live sync`, `Acoustics Research — 11 nodes · Live sync`)
- **Center Canvas (`flex-1 bg-surface p-6`):**
  - Canvas header: map title (`h1`), subtitle (`Excalidraw · Standalone`)
  - Floating toolbar (`aria-label="Excalidraw tools"`): `Select` (`near_me`), `Hand pan` (`pan_tool`), `Rectangle` (`check_box_outline_blank`), `Arrow` (`arrow_forward`), `Freehand` (`edit`), `Text` (`title`), zoom controls (`zoom_out`, mono `100%`, `zoom_in`)
  - Dotted spatial canvas with color-coded node cards:
    - **Root node (selected):** `bg-primary text-on-primary border-2 border-primary p-6` (`ROOT NODE` badge)
    - **Primary concept node:** `bg-surface-container-lowest border-2 border-primary p-4`
    - **Tertiary theory/constraint node:** `bg-surface-container-lowest border-2 border-tertiary p-4`
    - **Secondary/locked node:** `bg-surface-container-low border-2 border-secondary p-4`
- **Right Inspector (`w-72 border-l border-outline-variant bg-surface-container-low p-4`):**
  - Heading `Node inspector` + `Selected` badge
  - Editable fields: `Title` input, `Summary` textarea

### 4.4 Encrypted Journal (`node_11439092564115910102`, `1280×1024`)
- **Left Rail (`w-80`):**
  - Header `Journal` + `New entry` (`add`)
  - Filter input (`Filter journal entries`) + segmented filter: `All` | `Encrypted` | `Unlocked`
  - Entry cards: mono timestamp (`2026-12-25 · 21:40`), lock badge (`lock` `Encrypted` crimson pill or `lock_open` `Unlocked`), title, cipher label (`Cipher: AES-256-GCM`) when locked or preview snippet when unlocked
- **Main Stage (`flex-1 bg-surface-container-lowest p-8`):**
  - Encryption status bar: `enhanced_encryption` `Client-side encrypted · AES-256-GCM`, mono key fingerprint `Key SHA-256: 8f4a…c91e`, toggle button `Unlock to read` (`lock_open`)
  - **`#locked-panel` (`max-w-prose bg-surface-container-low border border-outline-variant rounded p-8`):**
    - Lock icon + entry title + explanation (*"Encrypted at rest. Enter your vault passphrase to decrypt its contents in memory."*)
    - Password field `Master passphrase` with hint (`Argon2id key derivation · Zero plaintext stored on disk`)
    - Secondary link `Manage encryption keys` + primary action `Decrypt & open entry` (`lock_open`)
  - **`#unlocked-panel` (`max-w-prose`):**
    - Header with mono meta (`2026-12-25 · 21:40 · Decrypted in memory`) and `h1` title
    - Long-form journal prose (`body-lg`, `65ch` measure)

### 4.5 Vault & Encryption Settings (`node_6037787616632263937`, `1280×1049`)
- Single-column centered settings stage (`main.flex-1.p-8`) with header `Vault & Encryption`:
  1. **Active Master Key** card (`key`): mono fingerprint `SHA-256: 8f4a · 92d1 · 4e0b · c91e`, `Cipher: AES-256-GCM · Key Derivation: Argon2id (64 MB)`, button `Rotate passphrase`
  2. **Journal Privacy** card:
     - `Auto-lock inactivity timer` selector (`5 minutes`, `15 minutes`, `1 hour`)
     - Toggle: `Encrypt new journal entries by default`
     - Toggle: `Hide encrypted titles in sidebar`
  3. **Recovery & Backup** card: 24-word recovery key note, buttons `Verify recovery phrase` (`verified_user`) and `Create encrypted snapshot`
  4. **Danger Zone** card (`bg-error-container border border-outline-variant rounded p-6`): `Purge local key cache` + `Purge keys` action

### 4.6 Login & Vault Unlock (`node_6292350871312610420`, `1280×1024`)
- Centered single card (`w-full max-w-md rounded bg-surface-container-lowest border-2 border-primary p-8 flex flex-col gap-6`):
  - Brand header `Khataa` + subtitle (*"Notes, Excalidraw mindmaps, and client-side encrypted journals."*)
  - Segmented tab bar (`aria-label="Authentication mode"`): `Sign in` (`login`) | `Create vault` (`person_add`) | `Unlock` (`lock_open`)
  - **`#panel-signin`:** `Email address`, `Password` (`visibility` toggle), `Forgot password?`, checkbox `Keep session active for 15 minutes`, CTA `Sign in to Khataa`
  - **`#panel-signup`:** `Display name`, `Email address`, `Master passphrase` (`Minimum 12 characters`, hint `Argon2id · Never leaves your device`), CTA `Create encrypted vault` (`shield`)
  - **`#panel-unlock`:** `Vault locked` + `AES-256-GCM` badge, `Master passphrase` (`visibility` toggle), CTA `Unlock vault` (`lock_open`)
  - **Recovery Dialog:** `Recover vault access`, `Email or recovery key` input, `Cancel` / `Send reset link`

---

## 5. Canonical Component Patterns

| Component | Variants | Key Classes |
| --- | --- | --- |
| **Badge** | `numeric`, `status`, `dot` | Numeric: `px-2 py-1 rounded-full bg-surface-container-high font-mono text-mono-sm tabular-nums`. Encrypted status: `bg-secondary-container text-on-secondary-container rounded-full text-label-sm` + `lock` icon. Dot: `w-2 h-2 rounded-full bg-secondary`. |
| **Button** | `primary`, `secondary`, `disabled`, `icon`, `with-icon`, `encrypt` | Primary: `bg-primary text-on-primary hover:bg-primary-container rounded px-4 py-2 text-label-lg`. Secondary: `border border-outline-variant bg-surface-container-lowest hover:bg-surface-container`. Encrypt: `bg-secondary text-on-secondary hover:bg-tertiary`. Icon: `w-9 h-9 rounded border border-outline-variant`. Transition: `120ms ease-out`. |
| **Card** | `elevated`, `action`, `interactive`, `interactive-low` | Base: `rounded border border-outline-variant bg-surface-container-lowest p-4`. Interactive hover: `hover:bg-surface-container focus-visible:ring-2 focus-visible:ring-primary`. |
| **Input Field** | `text`, `password`, `search-with-icon` | `w-full rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 text-body-md focus:border-primary focus:ring-1 focus:ring-primary`. Icon search adds `pl-9` + leading `search` icon. |
| **Tabs** | `horizontal`, `with-icon` | Track: `inline-flex p-1 rounded bg-surface-container border border-outline-variant gap-1`. Active tab: `rounded-sm bg-surface-container-lowest border border-outline-variant text-primary` (or `text-on-surface`). |
| **Typography** | `display`, `body`, `label`, `mono` | Headings: `font-headline text-display-lg text-balance`. Prose: `font-body text-body-lg max-w-prose text-pretty`. Meta/ciphers: `font-mono text-mono-sm tabular-nums`. |

---

## 6. Voice & Content Strategy

- **Tone:** Quiet, direct, trustworthy. No hype; state cryptography plainly (`Encrypted with AES-256-GCM`, `Vault locked`, `Unlock entry`).
- **Case:** Sentence case for headings, buttons, labels (`New note`, `Lock vault`, `Export recovery key`).
- **Terminology:** **Note** (general knowledge docs), **Mindmap** (spatial Excalidraw graphs), **Journal** (dated private entries), **Vault** (encryption keys & settings).
- **Formatting:** Monospace `tabular-nums` for timestamps, counts, and fingerprints (`2026-12-25 · 21:40`, `SHA-256: 8f4a…c91e`).

---

## 7. Icon Inventory (`Material Symbols Outlined`)

`account_tree`, `add`, `arrow_forward`, `check_box_outline_blank`, `close`, `description`, `edit`, `edit_note`, `enhanced_encryption`, `home`, `hub`, `ink_eraser`, `key`, `lock`, `lock_open`, `login`, `near_me`, `open_in_full`, `pan_tool`, `person_add`, `search`, `shield`, `sync`, `title`, `verified_user`, `visibility`, `zoom_in`, `zoom_out`

---

## 8. Implementation Notes for Frontend Refactor

- **Current repo mapping:** Map Stitch modes to existing pages/components:
  - `Home` → `HomeContent.tsx`
  - `Notes` → `LibraryContent.tsx` + `NoteComposer.tsx` / `CodeMirrorNoteEditor.tsx` (add switchable `Note | Excalidraw Map` tab)
  - `Mindmaps` → `MapEditor.tsx` (add left rail + right node inspector)
  - `Journal` → new encrypted-journal view (currently frontend-only; note client-side crypto & vault state can be mocked/local via Web Crypto + `sessionStorage`/`localStorage` while backend is removed)
  - `Vault` → `SettingsContent.tsx` (re-skin & add encryption/privacy controls)
  - `Login & Vault Unlock` → optional local vault gate modal/view (no Clerk backend required)
- **Tailwind v4:** Define all tokens in `@theme` inside `src/index.css` matching the exact hex values, font stacks, radii, spacing, and transition durations above.
- **No external runtime CDN dependency required** if bundling fonts via `@fontsource/*` or keep Google Fonts links in `index.html`.
