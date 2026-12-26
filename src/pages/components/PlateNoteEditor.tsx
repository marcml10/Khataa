import {
  BlockquotePlugin,
  BoldPlugin,
  CodePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  ItalicPlugin,
  StrikethroughPlugin,
} from '@platejs/basic-nodes/react'
import { upsertLink, unwrapLink } from '@platejs/link'
import { LinkPlugin } from '@platejs/link/react'
import { ListPlugin } from '@platejs/list/react'
import { ListStyleType, toggleList } from '@platejs/list'
import { MarkdownPlugin, deserializeMd, serializeMd } from '@platejs/markdown'
import { KEYS, type SlateEditor, type TElement, type Value } from 'platejs'
import {
  Plate,
  PlateContent,
  PlateElement,
  PlateLeaf,
  useEditorRef,
  useEditorSelection,
  usePlateEditor,
  type PlateElementProps,
  type PlateLeafProps,
} from 'platejs/react'
import { useCallback, useState, type FormEvent, type ReactNode } from 'react'
import remarkGfm from 'remark-gfm'
import { Icon } from '../../components/ui/Icon.tsx'

type ListAwareElement = TElement & {
  indent?: number
  listStyleType?: string
  listStart?: number
  checked?: boolean
}

function getSafeHref(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(trimmed)) return trimmed
  return undefined
}

function HeadingElement(
  props: PlateElementProps & { as: 'h1' | 'h2' | 'h3'; className: string },
) {
  const { as: Tag, className, attributes, children } = props
  return (
    <PlateElement {...props} as="div">
      <Tag {...attributes} className={className}>
        {children}
      </Tag>
    </PlateElement>
  )
}

function H1Element(props: PlateElementProps) {
  return (
    <HeadingElement
      {...props}
      as="h1"
      className="mb-2 mt-4 font-display text-display-lg-mobile text-on-surface"
    />
  )
}

function H2Element(props: PlateElementProps) {
  return (
    <HeadingElement
      {...props}
      as="h2"
      className="mb-2 mt-4 font-display text-headline-md text-on-surface"
    />
  )
}

function H3Element(props: PlateElementProps) {
  return (
    <HeadingElement
      {...props}
      as="h3"
      className="mb-1.5 mt-3 font-display text-title-md text-on-surface"
    />
  )
}

function BlockquoteElement(props: PlateElementProps) {
  return (
    <PlateElement
      {...props}
      as="blockquote"
      className="my-3 rounded-r border-l-4 border-primary bg-surface-container-low px-4 py-2 text-body-lg italic text-on-surface-variant"
    />
  )
}

function LinkElement(props: PlateElementProps) {
  const href = getSafeHref((props.element as TElement & { url?: unknown }).url)
  return (
    <PlateElement
      {...props}
      as="a"
      attributes={{
        ...props.attributes,
        href,
        target: href?.startsWith('http') ? '_blank' : undefined,
        rel: href?.startsWith('http') ? 'noreferrer noopener' : undefined,
      }}
      className="font-medium text-primary underline decoration-primary/50 underline-offset-2 hover:decoration-primary"
    />
  )
}

function ParagraphElement(props: PlateElementProps) {
  const editor = useEditorRef()
  const el = props.element as ListAwareElement
  const indent = el.indent ?? 0
  const styleType = el.listStyleType
  const isTodo = styleType === KEYS.listTodo
  const isBullet = styleType === ListStyleType.Disc
  const isOrdered = styleType === ListStyleType.Decimal

  const toggleChecked = (nextChecked: boolean) => {
    const path = props.path ?? editor.api.findPath(props.element)
    if (!path) return
    editor.tf.setNodes({ checked: nextChecked } as Partial<ListAwareElement>, { at: path })
  }

  if (styleType) {
    return (
      <PlateElement
        {...props}
        as="div"
        style={{ paddingLeft: `${Math.max(0, indent - 1) * 20}px` }}
        className="my-1 flex items-start gap-2 text-body-lg text-on-surface"
      >
        {isTodo ? (
          <span
            contentEditable={false}
            onMouseDown={(event) => event.preventDefault()}
            className="mt-1 flex shrink-0 items-center select-none"
          >
            <input
              type="checkbox"
              checked={Boolean(el.checked)}
              onChange={(event) => toggleChecked(event.target.checked)}
              aria-label="Toggle checklist item"
              className="h-4 w-4 cursor-pointer accent-primary"
            />
          </span>
        ) : isBullet ? (
          <span contentEditable={false} aria-hidden="true" className="mt-0.5 shrink-0 select-none text-primary">
            •
          </span>
        ) : isOrdered ? (
          <span
            contentEditable={false}
            aria-hidden="true"
            className="mt-0.5 shrink-0 select-none font-mono text-mono-sm text-on-surface-variant tabular-nums"
          >
            {el.listStart ?? 1}.
          </span>
        ) : null}
        <span className={`min-w-0 flex-1 ${isTodo && el.checked ? 'text-on-surface-variant line-through' : ''}`}>
          {props.children}
        </span>
      </PlateElement>
    )
  }

  return (
    <PlateElement {...props} as="p" className="my-2 text-body-lg text-on-surface" />
  )
}

function CodeLeaf(props: PlateLeafProps) {
  return (
    <PlateLeaf
      {...props}
      as="code"
      className="rounded-sm bg-surface-container px-1.5 py-0.5 font-mono text-[0.9em] text-on-surface"
    />
  )
}

function createPlugins() {
  return [
    H1Plugin.withComponent(H1Element),
    H2Plugin.withComponent(H2Element),
    H3Plugin.withComponent(H3Element),
    BlockquotePlugin.withComponent(BlockquoteElement),
    BoldPlugin,
    ItalicPlugin,
    StrikethroughPlugin,
    CodePlugin.withComponent(CodeLeaf),
    LinkPlugin.withComponent(LinkElement),
    ListPlugin,
    MarkdownPlugin.configure({
      options: {
        remarkPlugins: [remarkGfm],
      },
    }),
  ]
}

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

function ToolbarButton({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-sm border px-2 text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active
          ? 'border-primary bg-surface-container text-primary'
          : 'border-transparent bg-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
      }`}
    >
      {children}
    </button>
  )
}

function PlateToolbar() {
  const editor = useEditorRef()
  // Subscribe to selection changes so active states stay current.
  useEditorSelection()
  const [linkBarOpen, setLinkBarOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('https://')

  const isMarkActive = (key: string) => {
    const marks = editor.api.marks()
    return Boolean(marks && marks[key])
  }

  const currentBlock = editor.api.block()?.[0] as ListAwareElement | undefined
  const activeBlockType = currentBlock?.type
  const activeListStyle = currentBlock?.listStyleType
  const isLinkActive = Boolean(editor.api.above({ match: { type: KEYS.link } }))

  const toggleBlock = (type: string) => {
    const next = activeBlockType === type ? KEYS.p : type
    editor.tf.setNodes({ type: next, listStyleType: undefined, indent: undefined } as Partial<ListAwareElement>)
    editor.tf.focus()
  }

  const toggleMark = (key: string) => {
    editor.tf.toggleMark(key)
    editor.tf.focus()
  }

  const handleToggleList = (styleType: string) => {
    toggleList(editor, { listStyleType: styleType })
    editor.tf.focus()
  }

  const handleApplyLink = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = linkUrl.trim()
    if (!trimmed) {
      unwrapLink(editor)
    } else {
      upsertLink(editor, { url: trimmed })
    }
    setLinkBarOpen(false)
    setLinkUrl('https://')
    editor.tf.focus()
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="toolbar"
        aria-label="Note formatting"
        className="flex flex-wrap items-center gap-1.5 rounded border border-outline-variant bg-surface-container-low p-1.5"
      >
        <div className="flex items-center gap-0.5 border-r border-outline-variant pr-2" aria-label="Headings">
          <ToolbarButton label="Heading 1" active={activeBlockType === KEYS.h1} onClick={() => toggleBlock(KEYS.h1)}>
            <b>H1</b>
          </ToolbarButton>
          <ToolbarButton label="Heading 2" active={activeBlockType === KEYS.h2} onClick={() => toggleBlock(KEYS.h2)}>
            <b>H2</b>
          </ToolbarButton>
          <ToolbarButton label="Heading 3" active={activeBlockType === KEYS.h3} onClick={() => toggleBlock(KEYS.h3)}>
            <b>H3</b>
          </ToolbarButton>
        </div>

        <div className="flex items-center gap-0.5 border-r border-outline-variant pr-2" aria-label="Text style">
          <ToolbarButton label="Bold" active={isMarkActive(KEYS.bold)} onClick={() => toggleMark(KEYS.bold)}>
            <b>B</b>
          </ToolbarButton>
          <ToolbarButton label="Italic" active={isMarkActive(KEYS.italic)} onClick={() => toggleMark(KEYS.italic)}>
            <i>I</i>
          </ToolbarButton>
          <ToolbarButton
            label="Strikethrough"
            active={isMarkActive(KEYS.strikethrough)}
            onClick={() => toggleMark(KEYS.strikethrough)}
          >
            <s>S</s>
          </ToolbarButton>
          <ToolbarButton label="Inline code" active={isMarkActive(KEYS.code)} onClick={() => toggleMark(KEYS.code)}>
            <code className="font-mono">`</code>
          </ToolbarButton>
        </div>

        <div className="flex items-center gap-0.5 border-r border-outline-variant pr-2" aria-label="Blocks and lists">
          <ToolbarButton
            label="Blockquote"
            active={activeBlockType === KEYS.blockquote}
            onClick={() => toggleBlock(KEYS.blockquote)}
          >
            <Icon name="format_quote" size={16} />
          </ToolbarButton>
          <ToolbarButton
            label="Bulleted list"
            active={activeListStyle === ListStyleType.Disc}
            onClick={() => handleToggleList(ListStyleType.Disc)}
          >
            <Icon name="format_list_bulleted" size={16} />
          </ToolbarButton>
          <ToolbarButton
            label="Numbered list"
            active={activeListStyle === ListStyleType.Decimal}
            onClick={() => handleToggleList(ListStyleType.Decimal)}
          >
            <Icon name="format_list_numbered" size={16} />
          </ToolbarButton>
          <ToolbarButton
            label="Checklist"
            active={activeListStyle === KEYS.listTodo}
            onClick={() => handleToggleList(KEYS.listTodo)}
          >
            <Icon name="check_box" size={16} />
          </ToolbarButton>
          <ToolbarButton
            label="Link"
            active={isLinkActive || linkBarOpen}
            onClick={() => {
              if (isLinkActive && !linkBarOpen) {
                unwrapLink(editor)
                editor.tf.focus()
              } else {
                setLinkBarOpen((v) => !v)
              }
            }}
          >
            <Icon name="link" size={16} />
          </ToolbarButton>
        </div>

        <div className="flex items-center gap-0.5" aria-label="History">
          <button
            type="button"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              editor.undo()
              editor.tf.focus()
            }}
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-sm px-2 text-label-sm text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="undo" size={16} />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              editor.redo()
              editor.tf.focus()
            }}
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-sm px-2 text-label-sm text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="redo" size={16} />
          </button>
        </div>
      </div>

      {linkBarOpen && (
        <form
          onSubmit={handleApplyLink}
          className="flex items-center gap-2 rounded border border-outline-variant bg-surface-container-low px-3 py-2"
        >
          <input
            aria-label="Link URL"
            type="url"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder="https://example.com"
            className="flex-1 rounded-[6px] border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-body-md text-on-surface focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <button
            type="submit"
            className="rounded-[6px] bg-primary px-3 py-1 text-label-sm text-on-primary hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Apply link
          </button>
          <button
            type="button"
            onClick={() => setLinkBarOpen(false)}
            className="rounded-[6px] border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-label-sm text-on-surface-variant hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  )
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
  placeholder = 'Start writing…',
  tooLarge = false,
  message = '',
  minHeightClass = 'min-h-[380px]',
  onChange,
}: Omit<PlateNoteEditorProps, 'sessionKey'>) {
  const editor = usePlateEditor({
    plugins: createPlugins(),
    override: {
      components: {
        [KEYS.p]: ParagraphElement,
      },
    },
    value: (ed) => normalizeInitialValue(ed, initialValue),
  })

  const handleChange = useCallback(() => {
    try {
      const md = serializeMd(editor)
      onChange(md)
    } catch {
      // Skip transient serialization errors while user composes IME text.
    }
  }, [editor, onChange])

  return (
    <div className="flex flex-col gap-3">
      <Plate editor={editor} onChange={handleChange}>
        <PlateToolbar />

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

        <PlateContent
          aria-label={ariaLabel}
          placeholder={placeholder}
          className={`${minHeightClass} rounded border border-transparent px-2 py-2 font-body text-body-lg text-on-surface focus-visible:border-outline-variant focus-visible:outline-none`}
        />
      </Plate>
    </div>
  )
}

export default function PlateNoteEditor({ sessionKey, ...props }: PlateNoteEditorProps) {
  return <PlateNoteEditorInner key={sessionKey} {...props} />
}
