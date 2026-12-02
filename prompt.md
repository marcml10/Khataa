

## Core requirement
Do NOT build on raw contentEditable + document.execCommand (deprecated, inconsistent across browsers, and the main source of edge-case bugs). Use a proven editor framework: Tiptap (ProseMirror) preferred, or Lexical. Formatting must be stored as a structured document model (JSON), not as fragile HTML manipulation.

## Features
1. Inline formatting: Bold, Italic, Underline, Strikethrough
2. Text color and highlight color (color picker with presets + custom color, and a "reset to default" option)
3. Font size: dropdown/stepper (e.g., 10-48px) with a default size, applies to selection or to text typed next
4. Bulleted list, numbered list, and checklist (checkbox items that can be toggled by clicking, with checked items optionally shown struck through)
5. Nested lists via Tab / Shift+Tab indentation
6. Undo / Redo (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z)
7. Keyboard shortcuts: Ctrl/Cmd+B, I, U
8. Toolbar buttons show active state based on the current cursor/selection

## Behavior and edge cases that must work correctly
- Toggling a format with no selection affects the text typed next (stored marks), not the whole line
- Selection spanning mixed formatting: the button shows a mixed state, and clicking applies uniformly, then clicking again removes it
- Formatting applied across multiple paragraphs and list items
- Bold + italic + underline + color + size all combined on the same text without breaking or nesting incorrectly
- Pressing Enter in a list creates a new item; Enter on an empty item exits the list; Backspace at the start of an item lifts it out of the list
- Checklist: Enter creates a new unchecked item, and toggling one does not affect others; converting between bullet, numbered, and checklist keeps the text
- Switching a block between list types and normal paragraph preserves inline formatting
- Font size inside lists and checklists stays consistent with the bullet/checkbox alignment
- Pasting from Word, Google Docs, or web pages: sanitize to allowed formatting only (no junk styles or scripts); "paste as plain text" via Ctrl/Cmd+Shift+V
- Empty document, very long documents (5k+ words), and rapid toggling must not lag or corrupt the document
- Cursor/selection must not jump after applying formatting, and the editor must keep focus after toolbar clicks (use onMouseDown preventDefault on toolbar buttons)
- Works on mobile (touch selection, toolbar usable on small screens)
- Undo/redo correctly reverts formatting changes, not just text

## Persistence
- Auto-save to localStorage (debounced ~500ms) as JSON, restoring on reload
- Export as HTML and as plain text

## UI
- Clean, minimal toolbar with icons and tooltips, grouped logically (text style | color | size | lists | undo/redo)
- Sticky toolbar at top, comfortable writing area, light and dark mode
- Accessible: aria-labels, aria-pressed on toggle buttons, keyboard-navigable toolbar

## Deliverables
1. Full working code with a file structure
2. Short setup instructions
3. A manual test checklist covering every edge case listed above
4. Brief explanation of how the document model stores marks (bold/color/size) versus blocks (lists/checklists)

Before coding, briefly state the architecture and any assumptions. Then write the code.