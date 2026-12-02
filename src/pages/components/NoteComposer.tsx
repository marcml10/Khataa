import { useEffect, useState, type ReactNode } from 'react'
import { isNoteRecord, readSessionJson, removeSessionItem, writeSessionJson } from '../../client/lib/sessionStorage.ts'
import {
  decodeNoteBodyToMarkdown,
  MAX_NOTE_BODY_LENGTH,
  noteBodyToPlainText,
} from '../../shared/note-body.ts'
import { deriveExcerpt } from '../../shared/selectors.ts'
import type { Note, NoteFolder } from '../types'
import CodeMirrorNoteEditor from './CodeMirrorNoteEditor.tsx'

const NOTE_COMPOSER_SESSION_KEY = 'khataa:note-composer-session:v1'

type Draft = {
  title: string
  folder: NoteFolder
  scheduledFor: string
  body: string
  savedAt: number
}

type NoteComposerSession = {
  mode: 'picker' | 'writing'
  folder: NoteFolder | null
  editingNote: Note | null
  title: string
  scheduledFor: string
  body: string
  editorTheme: 'light' | 'dark'
}

function isNoteFolder(value: unknown): value is NoteFolder {
  return value === 'Personal' || value === 'Workspace' || value === 'Reading list'
}

function isNoteComposerSession(value: unknown): value is NoteComposerSession {
  if (!value || typeof value !== 'object') return false
  const session = value as Partial<NoteComposerSession>
  const validMode = session.mode === 'picker' || session.mode === 'writing'
  const validFolder =
    session.mode === 'writing'
      ? isNoteFolder(session.folder)
      : session.folder === null || isNoteFolder(session.folder)
  return (
    validMode &&
    validFolder &&
    (session.editingNote === null || isNoteRecord(session.editingNote)) &&
    typeof session.title === 'string' &&
    typeof session.scheduledFor === 'string' &&
    typeof session.body === 'string' &&
    (session.editorTheme === 'light' || session.editorTheme === 'dark')
  )
}

function readDraft(key: string): Draft | null {
  try {
    const serialized = localStorage.getItem(key)
    if (!serialized) return null
    const value: unknown = JSON.parse(serialized)
    if (!value || typeof value !== 'object') return null
    const draft = value as Partial<Draft> & { content?: unknown }
    if (typeof draft.title !== 'string') return null
    if (!['Personal', 'Workspace', 'Reading list'].includes(String(draft.folder))) return null

    const body =
      typeof draft.body === 'string'
        ? draft.body
        : typeof draft.content === 'string'
          ? decodeNoteBodyToMarkdown(draft.content)
          : null
    if (body === null) return null

    return {
      title: draft.title,
      folder: draft.folder as NoteFolder,
      scheduledFor: typeof draft.scheduledFor === 'string' ? draft.scheduledFor : '',
      body,
      savedAt: Number(draft.savedAt) || Date.now(),
    }
  } catch {
    return null
  }
}

function downloadText(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function NoteComposer({
  notes,
  notesReady = false,
  onSave,
  onUpdate,
  children,
}: {
  notes?: Note[]
  notesReady?: boolean
  onSave: (note: Note) => void | Promise<void>
  onUpdate: (note: Note) => void | Promise<void>
  children: (openComposer: () => void, openNote: (note: Note) => void) => ReactNode
}) {
  const [initialSession] = useState(() =>
    readSessionJson(NOTE_COMPOSER_SESSION_KEY, isNoteComposerSession),
  )
  const [mode, setMode] = useState<'closed' | 'picker' | 'writing'>(
    () => initialSession?.mode ?? 'closed',
  )
  const [folder, setFolder] = useState<NoteFolder | null>(() => initialSession?.folder ?? null)
  const [title, setTitle] = useState(() => initialSession?.title ?? '')
  const [scheduledFor, setScheduledFor] = useState(() => initialSession?.scheduledFor ?? '')
  const [editingNote, setEditingNote] = useState<Note | null>(
    () => initialSession?.editingNote ?? null,
  )
  const [initialBody, setInitialBody] = useState(() => initialSession?.body ?? '')
  const [body, setBody] = useState(() => initialSession?.body ?? '')
  const [sessionId, setSessionId] = useState(0)
  const [message, setMessage] = useState('')
  const [editorTheme, setEditorTheme] = useState<'light' | 'dark'>(
    () => initialSession?.editorTheme ?? 'light',
  )

  const draftKey = editingNote
    ? `khataa:note-draft:v1:${editingNote.id}`
    : 'khataa:note-draft:v1:new'

  const bodyTooLarge = body.length > MAX_NOTE_BODY_LENGTH
  const missingOriginalNote = Boolean(
    notesReady && editingNote && notes && !notes.some((note) => note.id === editingNote.id),
  )
  const effectiveEditingNote = missingOriginalNote ? null : editingNote
  const displayMessage =
    message ||
    (missingOriginalNote
      ? 'Original note is no longer available; saving will create a new note.'
      : '')

  useEffect(() => {
    if (mode === 'closed') return
    writeSessionJson(NOTE_COMPOSER_SESSION_KEY, {
      mode,
      folder,
      editingNote: effectiveEditingNote,
      title,
      scheduledFor,
      body: bodyTooLarge ? body.slice(0, MAX_NOTE_BODY_LENGTH) : body,
      editorTheme,
    } satisfies NoteComposerSession)
  }, [mode, folder, effectiveEditingNote, title, scheduledFor, body, bodyTooLarge, editorTheme, sessionId])

  useEffect(() => {
    if (mode !== 'writing' || !folder || bodyTooLarge) return
    const timeout = window.setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            title,
            folder,
            scheduledFor,
            body,
            savedAt: Date.now(),
          } satisfies Draft),
        )
      } catch {
        setMessage('Draft recovery is unavailable in this browser session.')
      }
    }, 500)
    return () => window.clearTimeout(timeout)
  }, [mode, folder, title, scheduledFor, body, bodyTooLarge, draftKey])

  const startWriting = (
    note: Note | null,
    nextFolder: NoteFolder,
    nextBody: string,
    nextTitle: string,
    nextSchedule: string,
  ) => {
    setEditingNote(note)
    setFolder(nextFolder)
    setTitle(nextTitle)
    setScheduledFor(nextSchedule)
    setInitialBody(nextBody)
    setBody(nextBody)
    setSessionId((id) => id + 1)
    setMessage('')
    setMode('writing')
  }

  const openComposer = () => {
    setEditingNote(null)
    setFolder(null)
    setTitle('')
    setScheduledFor('')
    setInitialBody('')
    setBody('')
    setMessage('')
    setMode('picker')
  }

  const openNote = (note: Note) => {
    const noteFolder: NoteFolder =
      note.category === 'PERSONAL'
        ? 'Personal'
        : note.category === 'WORKSPACE'
          ? 'Workspace'
          : 'Reading list'
    const draft = readDraft(`khataa:note-draft:v1:${note.id}`)
    if (draft) {
      startWriting(note, draft.folder, draft.body, draft.title, draft.scheduledFor)
      return
    }
    startWriting(
      note,
      noteFolder,
      decodeNoteBodyToMarkdown(note.body),
      note.title,
      note.scheduledFor?.slice(0, 10) ?? '',
    )
  }

  const discard = () => {
    try {
      localStorage.removeItem(draftKey)
    } catch {
      /* Ignore unavailable storage. */
    }
    removeSessionItem(NOTE_COMPOSER_SESSION_KEY)
    setMode('closed')
    setFolder(null)
    setEditingNote(null)
    setInitialBody('')
    setBody('')
    setScheduledFor('')
    setMessage('')
  }

  const save = async () => {
    if (!folder || bodyTooLarge) return
    const colors: Record<NoteFolder, string> = {
      Personal: 'lavender',
      Workspace: 'peach',
      'Reading list': 'mint',
    }
    const now = Date.now()
    const savedNote: Note = {
      id: effectiveEditingNote?.id ?? `note-${now}`,
      updatedAt: now,
      title: title.trim() || 'Untitled note',
      category:
        effectiveEditingNote?.category ??
        (folder === 'Reading list' ? 'READING' : folder.toUpperCase()),
      date: 'Just now',
      color: effectiveEditingNote?.color ?? colors[folder],
      excerpt: deriveExcerpt(body) || 'No writing yet.',
      body,
      scheduledFor: scheduledFor || null,
    }

    let draftSaved = false
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          title,
          folder,
          scheduledFor,
          body,
          savedAt: Date.now(),
        } satisfies Draft),
      )
      draftSaved = true
    } catch {
      setMessage('Local draft recovery is unavailable in this browser session.')
    }

    try {
      if (effectiveEditingNote) await onUpdate(savedNote)
      else await onSave(savedNote)
    } catch {
      setMessage(
        draftSaved
          ? effectiveEditingNote
            ? 'Unable to update this note. Your draft is saved locally.'
            : 'Unable to save this note. Your draft is saved locally.'
          : effectiveEditingNote
            ? 'Unable to update this note, and local draft recovery is unavailable.'
            : 'Unable to save this note, and local draft recovery is unavailable.',
      )
      return
    }

    try {
      localStorage.removeItem(draftKey)
    } catch {
      /* Ignore unavailable storage. */
    }
    removeSessionItem(NOTE_COMPOSER_SESSION_KEY)
    setMode('closed')
    setFolder(null)
    setEditingNote(null)
    setInitialBody('')
    setBody('')
    setScheduledFor('')
    setMessage('')
  }

  const exportDocument = (kind: 'markdown' | 'text') => {
    const safeName =
      (title.trim() || 'note')
        .replace(/[^\p{L}\p{N}-]+/gu, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase() || 'note'
    if (kind === 'markdown') {
      downloadText(`${safeName}.md`, body, 'text/markdown;charset=utf-8')
    } else {
      downloadText(`${safeName}.txt`, noteBodyToPlainText(body), 'text/plain;charset=utf-8')
    }
  }

  if (mode === 'writing') {
    return (
      <main className="workspace-main note-writing-page">
        <section className={`note-editor note-editor-theme-${editorTheme}`}>
          <div className="note-editor-actions">
            <button type="button" className="text-button" onClick={discard}>
              ← Back
            </button>
            <div className="note-editor-actions-right">
              <button
                type="button"
                className="text-button"
                onClick={() => exportDocument('markdown')}
              >
                Export Markdown
              </button>
              <button type="button" className="text-button" onClick={() => exportDocument('text')}>
                Export text
              </button>
              <button
                type="button"
                className="text-button"
                aria-pressed={editorTheme === 'dark'}
                aria-label="Toggle editor dark mode"
                onClick={() =>
                  setEditorTheme((theme) => (theme === 'light' ? 'dark' : 'light'))
                }
              >
                {editorTheme === 'light' ? 'Dark mode' : 'Light mode'}
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={save}
                disabled={bodyTooLarge}
              >
                Save note
              </button>
            </div>
          </div>
          <div className="note-editor-folder">{folder}</div>
          <input
            className="note-title-input"
            aria-label="Note title"
            placeholder="Untitled note"
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoFocus
          />
          <label className="note-schedule-field">
            Schedule{' '}
            <input
              type="date"
              aria-label="Schedule note"
              value={scheduledFor.slice(0, 10)}
              onChange={(event) => setScheduledFor(event.target.value)}
            />
          </label>
          <CodeMirrorNoteEditor
            sessionKey={sessionId}
            initialValue={initialBody}
            editorTheme={editorTheme}
            tooLarge={bodyTooLarge}
            message={displayMessage}
            onChange={setBody}
          />
        </section>
      </main>
    )
  }

  return (
    <>
      {children(openComposer, openNote)}
      {mode === 'picker' && (
        <div className="note-picker-backdrop" role="presentation" onClick={discard}>
          <section
            className="note-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby="note-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="note-picker-title">Choose a place for your note</h2>
            <p>Your note will be saved in this space.</p>
            {(['Personal', 'Workspace', 'Reading list'] as NoteFolder[]).map((nextFolder) => (
              <button
                type="button"
                key={nextFolder}
                onClick={() => {
                  const draft = readDraft('khataa:note-draft:v1:new')
                  if (draft) {
                    startWriting(null, draft.folder, draft.body, draft.title, draft.scheduledFor)
                  } else {
                    startWriting(null, nextFolder, '', '', '')
                  }
                }}
              >
                {nextFolder}
                <span>↗</span>
              </button>
            ))}
            <button type="button" className="note-picker-cancel" onClick={discard}>
              Cancel
            </button>
          </section>
        </div>
      )}
    </>
  )
}
