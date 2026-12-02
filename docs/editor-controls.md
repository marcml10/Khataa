# Note editor setup and manual checklist

## Setup

The note composer uses CodeMirror 6 with Markdown (`@codemirror/lang-markdown`) and history undo and redo (`@codemirror/commands`). From the repository root, install dependencies and start the local app:

```sh
npm install
npm run dev
```

Open the app, create or open a note, and use the formatting toolbar or Markdown syntax directly inside the editor. Use the **Dark mode** / **Light mode** button in the editor header to switch editor themes.

Note bodies are stored directly as plain Markdown strings (`MAX_NOTE_BODY_LENGTH = 100,000`). Legacy `khataa:tiptap-json:v1:` and `<!--khataa-richtext-v1-->` bodies convert to Markdown automatically when opened, without any TipTap or ProseMirror runtime dependencies.

## Manual checklist

- [ ] Format selected text with bold (`**`), italic (`*`), strikethrough (`~~`), and inline code (`` ` ``) via toolbar buttons or `Ctrl/Cmd+B`, `Ctrl/Cmd+I`, and `Ctrl/Cmd+Shift+X`.
- [ ] Toggle a heading (`# `), bulleted list (`- `), numbered list (`1. `), or checklist (`- [ ] `) across single or multi-line selections.
- [ ] Use **Toggle task** (`✓`) on a checklist line to switch between `- [ ]` and `- [x]`.
- [ ] Press `Tab` and `Shift+Tab` inside lists to indent or outdent lines.
- [ ] Use `Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z` (or toolbar **Undo** and **Redo**) across both typed text and toolbar formatting changes.
- [ ] Click toolbar buttons while text is selected and verify editor focus and selection stay active.
- [ ] Leave an edit for at least 500 ms, reload, and verify draft recovery restores title, Markdown body, folder, schedule, and dark/light theme. Save or click **← Back** and verify the draft clears.
- [ ] Click **Export Markdown** and **Export text** and verify `.md` and `.txt` downloads match the note content.
- [ ] Paste or enter more than 100,000 characters and verify the alert displays and disables **Save note** until trimmed.
