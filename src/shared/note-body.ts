export const LEGACY_TIPTAP_JSON_PREFIX = 'khataa:tiptap-json:v1:'
export const LEGACY_RICH_HTML_PREFIX = '<!--khataa-richtext-v1-->'
export const MAX_NOTE_BODY_LENGTH = 100_000

interface LegacyMark {
  type?: string
}

interface LegacyJsonNode {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: LegacyMark[]
  content?: LegacyJsonNode[]
}

function applyLegacyMarks(text: string, marks: readonly LegacyMark[] | undefined): string {
  if (!marks || marks.length === 0 || !text) return text
  let next = text
  for (const mark of marks) {
    if (mark.type === 'code') next = `\`${next}\``
    else if (mark.type === 'bold') next = `**${next}**`
    else if (mark.type === 'italic') next = `*${next}*`
    else if (mark.type === 'strike') next = `~~${next}~~`
  }
  return next
}

function renderLegacyNodeToMarkdown(node: LegacyJsonNode, depth = 0): string {
  if (typeof node.text === 'string') return applyLegacyMarks(node.text, node.marks)
  if (node.type === 'hardBreak') return '\n'

  const children = node.content ?? []
  if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
    return children
      .map((item, index) => {
        const marker =
          node.type === 'taskList'
            ? item.attrs?.checked
              ? '- [x] '
              : '- [ ] '
            : node.type === 'orderedList'
              ? `${index + 1}. `
              : '- '
        const content = renderLegacyNodeToMarkdown(item, depth + 1).trim()
        return `${'  '.repeat(depth)}${marker}${content}`
      })
      .join('\n')
  }

  if (node.type === 'heading') {
    const level = Math.min(6, Math.max(1, Number(node.attrs?.level) || 1))
    return `${'#'.repeat(level)} ${children.map((child) => renderLegacyNodeToMarkdown(child, depth)).join('')}`
  }

  if (node.type === 'blockquote') {
    return children
      .map((child) => renderLegacyNodeToMarkdown(child, depth))
      .join('\n')
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n')
  }

  if (node.type === 'listItem' || node.type === 'taskItem' || node.type === 'doc') {
    return children.map((child) => renderLegacyNodeToMarkdown(child, depth)).join('\n')
  }

  return children.map((child) => renderLegacyNodeToMarkdown(child, depth)).join('')
}

function stripHtmlToMarkdown(html: string): string {
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|ul|ol|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function decodeNoteBodyToMarkdown(body: string): string {
  if (body.startsWith(LEGACY_TIPTAP_JSON_PREFIX)) {
    const raw = body.slice(LEGACY_TIPTAP_JSON_PREFIX.length)
    try {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && (parsed as LegacyJsonNode).type === 'doc') {
        return renderLegacyNodeToMarkdown(parsed as LegacyJsonNode).trim()
      }
    } catch {
      return raw
    }
    return raw
  }

  if (body.startsWith(LEGACY_RICH_HTML_PREFIX)) {
    return stripHtmlToMarkdown(body.slice(LEGACY_RICH_HTML_PREFIX.length))
  }

  return body
}

export function stripMarkdownSyntax(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?|```/g, ''))
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/^[ \t]*>[ \t]?/gm, '')
    .replace(/^[ \t]*[-*+][ \t]+\[[xX ]?\][ \t]*/gm, '')
    .replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+/gm, '')
    .replace(/(\*\*|__|~~|\*|_)(.*?)\1/g, '$2')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function noteBodyToPlainText(body: string): string {
  const markdown = decodeNoteBodyToMarkdown(body)
  return stripMarkdownSyntax(markdown)
}
