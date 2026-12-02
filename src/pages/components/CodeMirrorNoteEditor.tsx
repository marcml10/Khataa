import { defaultKeymap, history, historyKeymap, indentWithTab, redo, undo } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, keymap, placeholder } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { useEffect, useRef, useState } from 'react'
import {
  isLinePrefixActive,
  isMarkerActive,
  toggleChecklistItem,
  toggleInlineWrap,
  toggleLinePrefix,
} from '../../client/lib/markdownCommands.ts'

interface ActiveFormats {
  bold: boolean
  italic: boolean
  strike: boolean
  code: boolean
  heading: boolean
  bullet: boolean
  ordered: boolean
  checklist: boolean
}

const EMPTY_FORMATS: ActiveFormats = {
  bold: false,
  italic: false,
  strike: false,
  code: false,
  heading: false,
  bullet: false,
  ordered: false,
  checklist: false,
}

function readActiveFormats(state: EditorState): ActiveFormats {
  return {
    bold: isMarkerActive(state, '**'),
    italic: isMarkerActive(state, '*'),
    strike: isMarkerActive(state, '~~'),
    code: isMarkerActive(state, '`'),
    heading: isLinePrefixActive(state, '# '),
    bullet: isLinePrefixActive(state, '- '),
    ordered: isLinePrefixActive(state, '1. '),
    checklist: isLinePrefixActive(state, '- [ ] '),
  }
}

const lightHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: '700', color: '#31362d' },
  { tag: tags.strong, fontWeight: '700', color: '#2b2e26' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through', color: '#83847c' },
  { tag: tags.monospace, fontFamily: 'ui-monospace, monospace', backgroundColor: '#f1f3ee' },
  { tag: tags.link, color: '#52674e', textDecoration: 'underline' },
])

const darkHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: '700', color: '#edf1e9' },
  { tag: tags.strong, fontWeight: '700', color: '#ffffff' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through', color: '#9aa395' },
  { tag: tags.monospace, fontFamily: 'ui-monospace, monospace', backgroundColor: '#2d332c' },
  { tag: tags.link, color: '#a5bd9b', textDecoration: 'underline' },
])

function buildThemeExtension(theme: 'light' | 'dark') {
  const isDark = theme === 'dark'
  return [
    EditorView.theme(
      {
        '&': {
          backgroundColor: 'transparent',
          color: isDark ? '#e7ebe3' : '#383b33',
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '14px',
        },
        '.cm-scroller': {
          fontFamily: "'DM Sans', sans-serif",
          lineHeight: '1.8',
          minHeight: '380px',
        },
        '.cm-content': {
          padding: '8px 0',
          caretColor: isDark ? '#a5bd9b' : '#52674e',
        },
        '&.cm-focused': {
          outline: 'none',
        },
        '.cm-cursor': {
          borderLeftColor: isDark ? '#a5bd9b' : '#52674e',
        },
        '.cm-selectionBackground, ::selection': {
          backgroundColor: isDark ? '#3a4937 !important' : '#e5ece0 !important',
        },
        '.cm-placeholder': {
          color: isDark ? '#7f887c' : '#b0b2a9',
        },
      },
      { dark: isDark },
    ),
    syntaxHighlighting(isDark ? darkHighlight : lightHighlight),
  ]
}

export interface CodeMirrorNoteEditorProps {
  sessionKey: string | number
  initialValue: string
  editorTheme: 'light' | 'dark'
  tooLarge: boolean
  message: string
  onChange: (value: string) => void
}

export default function CodeMirrorNoteEditor({
  sessionKey,
  initialValue,
  editorTheme,
  tooLarge,
  message,
  onChange,
}: CodeMirrorNoteEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const themeCompartmentRef = useRef(new Compartment())
  const onChangeRef = useRef(onChange)
  const initialValueRef = useRef(initialValue)
  const initialThemeRef = useRef(editorTheme)
  const [formats, setFormats] = useState<ActiveFormats>(EMPTY_FORMATS)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const state = EditorState.create({
      doc: initialValueRef.current,
      extensions: [
        history(),
        markdown(),
        EditorView.lineWrapping,
        placeholder('Start writing in Markdown...'),
        EditorView.contentAttributes.of({
          role: 'textbox',
          'aria-label': 'Note body',
          'aria-multiline': 'true',
        }),
        themeCompartmentRef.current.of(buildThemeExtension(initialThemeRef.current)),
        keymap.of([
          { key: 'Mod-b', run: toggleInlineWrap('**') },
          { key: 'Mod-i', run: toggleInlineWrap('*') },
          { key: 'Mod-Shift-x', run: toggleInlineWrap('~~') },
          indentWithTab,
          ...historyKeymap,
          ...defaultKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString())
          }
          if (update.docChanged || update.selectionSet) {
            setFormats(readActiveFormats(update.state))
          }
        }),
      ],
    })

    const view = new EditorView({ state, parent: host })
    viewRef.current = view
    return () => {
      view.destroy()
      viewRef.current = null
    }
  }, [sessionKey])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(buildThemeExtension(editorTheme)),
    })
  }, [editorTheme])

  const runCommand = (command: (view: EditorView) => boolean) => {
    const view = viewRef.current
    if (!view) return
    view.focus()
    command(view)
  }

  const toggleButton = (
    label: string,
    active: boolean,
    glyph: React.ReactNode,
    command: (view: EditorView) => boolean,
  ) => (
    <button
      type="button"
      className={`note-toolbar-button${active ? ' active' : ''}`}
      aria-label={label}
      aria-pressed={active}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => runCommand(command)}
    >
      {glyph}
    </button>
  )

  return (
    <>
      <div className="note-format-toolbar" role="toolbar" aria-label="Note formatting">
        <div className="note-toolbar-group" aria-label="Text style">
          {toggleButton('Bold', formats.bold, <b>B</b>, toggleInlineWrap('**'))}
          {toggleButton('Italic', formats.italic, <i>I</i>, toggleInlineWrap('*'))}
          {toggleButton('Strikethrough', formats.strike, <s>S</s>, toggleInlineWrap('~~'))}
          {toggleButton('Inline code', formats.code, <code>`</code>, toggleInlineWrap('`'))}
        </div>
        <div className="note-toolbar-group" aria-label="Blocks and lists">
          {toggleButton('Heading', formats.heading, <b>H1</b>, toggleLinePrefix('# '))}
          {toggleButton('Bulleted list', formats.bullet, '•≡', toggleLinePrefix('- '))}
          {toggleButton('Numbered list', formats.ordered, '1≡', toggleLinePrefix('1. '))}
          {toggleButton('Checklist', formats.checklist, '☑', toggleLinePrefix('- [ ] '))}
          <button
            type="button"
            className="note-toolbar-button"
            aria-label="Toggle task"
            title="Toggle checklist item"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(toggleChecklistItem)}
          >
            ✓
          </button>
        </div>
        <div className="note-toolbar-group" aria-label="History">
          <button
            type="button"
            className="note-toolbar-button"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(undo)}
          >
            ↶
          </button>
          <button
            type="button"
            className="note-toolbar-button"
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(redo)}
          >
            ↷
          </button>
        </div>
      </div>
      {tooLarge && (
        <p className="note-editor-error" role="alert">
          This note is over the 100,000 character limit. Remove some content before saving.
        </p>
      )}
      {message && (
        <p className="note-editor-error" role="status">
          {message}
        </p>
      )}
      <div ref={hostRef} className="note-body-input note-cm-host" />
    </>
  )
}
