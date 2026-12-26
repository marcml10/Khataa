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
  { tag: tags.heading, fontWeight: '700', fontFamily: '"Red Hat Display", sans-serif', color: '#2A2B51' },
  { tag: tags.strong, fontWeight: '700', color: '#001B61' },
  { tag: tags.emphasis, fontStyle: 'italic', color: '#2A2B51' },
  { tag: tags.strikethrough, textDecoration: 'line-through', color: '#575881' },
  { tag: tags.monospace, fontFamily: '"Red Hat Mono", monospace', backgroundColor: '#E8E6FF', color: '#2A2B51' },
  { tag: tags.quote, color: '#575881', fontStyle: 'italic' },
  { tag: tags.link, color: '#004BE3', textDecoration: 'underline' },
])

const darkHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: '700', fontFamily: '"Red Hat Display", sans-serif', color: '#F2F1FF' },
  { tag: tags.strong, fontWeight: '700', color: '#FFFFFF' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through', color: '#9999C6' },
  { tag: tags.monospace, fontFamily: '"Red Hat Mono", monospace', backgroundColor: '#2A2B51' },
  { tag: tags.link, color: '#819BFF', textDecoration: 'underline' },
])

function buildThemeExtension(theme: 'light' | 'dark') {
  const isDark = theme === 'dark'
  return [
    EditorView.theme(
      {
        '&': {
          backgroundColor: 'transparent',
          color: isDark ? '#F2F1FF' : '#2A2B51',
          fontFamily: '"Instrument Sans", system-ui, sans-serif',
          fontSize: '16px',
        },
        '.cm-scroller': {
          fontFamily: '"Instrument Sans", system-ui, sans-serif',
          lineHeight: '1.65',
          minHeight: '380px',
        },
        '.cm-content': {
          padding: '8px 0',
          caretColor: isDark ? '#819BFF' : '#004BE3',
        },
        '&.cm-focused': {
          outline: 'none',
        },
        '.cm-cursor': {
          borderLeftColor: isDark ? '#819BFF' : '#004BE3',
        },
        '.cm-selectionBackground, ::selection': {
          backgroundColor: isDark ? '#2A2B51 !important' : '#E1E0FF !important',
        },
        '.cm-placeholder': {
          color: isDark ? '#9999C6' : '#72739E',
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
        placeholder('Start writing in Markdown…'),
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
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-sm border px-2 text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active
          ? 'border-primary bg-surface-container text-primary'
          : 'border-transparent bg-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
      }`}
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
    <div className="khataa-cm-editor flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-2 rounded border border-outline-variant bg-surface-container-low p-1.5"
        role="toolbar"
        aria-label="Note formatting"
      >
        <div className="flex items-center gap-0.5 pr-2 border-r border-outline-variant" aria-label="Text style">
          {toggleButton('Bold', formats.bold, <b>B</b>, toggleInlineWrap('**'))}
          {toggleButton('Italic', formats.italic, <i>I</i>, toggleInlineWrap('*'))}
          {toggleButton('Strikethrough', formats.strike, <s>S</s>, toggleInlineWrap('~~'))}
          {toggleButton('Inline code', formats.code, <code className="font-mono">`</code>, toggleInlineWrap('`'))}
        </div>
        <div className="flex items-center gap-0.5 pr-2 border-r border-outline-variant" aria-label="Blocks and lists">
          {toggleButton('Heading', formats.heading, <b>H1</b>, toggleLinePrefix('# '))}
          {toggleButton('Bulleted list', formats.bullet, '•≡', toggleLinePrefix('- '))}
          {toggleButton('Numbered list', formats.ordered, '1≡', toggleLinePrefix('1. '))}
          {toggleButton('Checklist', formats.checklist, '☑', toggleLinePrefix('- [ ] '))}
          <button
            type="button"
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-sm px-2 text-label-sm text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Toggle task"
            title="Toggle checklist item"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(toggleChecklistItem)}
          >
            ✓
          </button>
        </div>
        <div className="flex items-center gap-0.5" aria-label="History">
          <button
            type="button"
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-sm px-2 text-label-sm text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(undo)}
          >
            ↶
          </button>
          <button
            type="button"
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-sm px-2 text-label-sm text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
        <p className="rounded border border-error bg-error-container px-3 py-2 text-label-sm text-on-error-container" role="alert">
          This note is over the 100,000 character limit. Remove some content before saving.
        </p>
      )}
      {message && (
        <p className="rounded border border-outline-variant bg-surface-container px-3 py-2 text-label-sm text-on-surface" role="status" aria-live="polite">
          {message}
        </p>
      )}
      <div ref={hostRef} className="min-h-[380px] rounded border border-transparent focus-within:border-outline-variant focus-within:bg-surface-container-lowest/50 px-1" />
    </div>
  )
}
