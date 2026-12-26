import { deserializeMd, serializeMd } from '@platejs/markdown'
import { KEYS, type SlateEditor, type Value } from 'platejs'
import { Plate, usePlateEditor } from 'platejs/react'
import { useCallback } from 'react'

import { EditorKit } from '@/components/editor/editor-kit'
import { SettingsDialog } from '@/components/editor/settings-dialog'
import { Editor, EditorContainer } from '@/components/ui/editor'

function normalizeInitialValue(editor: SlateEditor, markdown: string): Value {
  const trimmed = markdown.trim()
  if (!trimmed) {
    return [{ type: KEYS.p, children: [{ text: '' }] }]
  }
  try {
    const parsed = deserializeMd(editor, markdown)
    if (Array.isArray(parsed) && parsed.length > 0) return parsed
  } catch {
    // Fallback to plain paragraph if malformed Markdown cannot be parsed.
  }
  return [{ type: KEYS.p, children: [{ text: markdown }] }]
}

export interface PlateNoteEditorProps {
  sessionKey: string | number
  initialValue: string
  ariaLabel?: string
  placeholder?: string
  tooLarge?: boolean
  message?: string
  minHeightClass?: string
  onChange: (markdown: string) => void
}

function PlateNoteEditorInner({
  initialValue,
  ariaLabel = 'Note body',
  placeholder = 'Type / for commands, or start writing…',
  tooLarge = false,
  message = '',
  minHeightClass = 'min-h-[420px]',
  onChange,
}: Omit<PlateNoteEditorProps, 'sessionKey'>) {
  const editor = usePlateEditor({
    plugins: EditorKit,
    value: (ed) => normalizeInitialValue(ed, initialValue),
  })

  const handleChange = useCallback(() => {
    try {
      const md = serializeMd(editor)
      onChange(md)
    } catch {
      // Skip transient serialization errors during IME composition.
    }
  }, [editor, onChange])

  return (
    <div className="flex flex-col gap-3">
      {tooLarge && (
        <p
          role="alert"
          className="rounded border border-error bg-error-container px-3 py-2 text-label-sm text-on-error-container"
        >
          This note is over the 100,000 character limit. Remove some content before saving.
        </p>
      )}
      {message && (
        <p
          role="status"
          aria-live="polite"
          className="rounded border border-outline-variant bg-surface-container px-3 py-2 text-label-sm text-on-surface"
        >
          {message}
        </p>
      )}

      <div className={`rounded border border-outline-variant bg-surface-container-lowest overflow-hidden ${minHeightClass}`}>
        <Plate editor={editor} onChange={handleChange}>
          <EditorContainer className={minHeightClass}>
            <Editor
              variant="default"
              aria-label={ariaLabel}
              placeholder={placeholder}
              className="px-6 py-4"
            />
          </EditorContainer>
          <SettingsDialog />
        </Plate>
      </div>
    </div>
  )
}

export default function PlateNoteEditor({ sessionKey, ...props }: PlateNoteEditorProps) {
  return <PlateNoteEditorInner key={sessionKey} {...props} />
}
