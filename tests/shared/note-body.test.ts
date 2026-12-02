import { describe, expect, it } from 'vitest'
import {
  decodeNoteBodyToMarkdown,
  LEGACY_RICH_HTML_PREFIX,
  LEGACY_TIPTAP_JSON_PREFIX,
  noteBodyToPlainText,
} from '../../src/shared/note-body'

describe('note-body Markdown and legacy recovery helpers', () => {
  it('preserves plain Markdown strings directly', () => {
    const md = '# Heading\n\n- [ ] First task\n- **Bold** and *italic* and ~~gone~~'
    expect(decodeNoteBodyToMarkdown(md)).toBe(md)
    expect(noteBodyToPlainText(md)).toBe('Heading\n\nFirst task\nBold and italic and gone')
  })

  it('recovers legacy TipTap JSON documents to Markdown without TipTap deps', () => {
    const legacy = `${LEGACY_TIPTAP_JSON_PREFIX}${JSON.stringify({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Plan' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Focus', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' first' },
          ],
        },
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ship CM6' }] }],
            },
          ],
        },
      ],
    })}`

    expect(decodeNoteBodyToMarkdown(legacy)).toBe('## Plan\n**Focus** first\n- [x] Ship CM6')
    expect(noteBodyToPlainText(legacy)).toBe('Plan\nFocus first\nShip CM6')
  })

  it('recovers legacy HTML and malformed TipTap JSON safely', () => {
    const html = `${LEGACY_RICH_HTML_PREFIX}<p>Hello <b>world</b></p><p>Next line</p>`
    expect(decodeNoteBodyToMarkdown(html)).toBe('Hello world\nNext line')

    const broken = `${LEGACY_TIPTAP_JSON_PREFIX}{broken`
    expect(decodeNoteBodyToMarkdown(broken)).toBe('{broken')
  })

  it('strips 100,000 chars within 15 ms', () => {
    const large = '# Title\n- **Item** and *more* text\n'.repeat(3000).slice(0, 100_000)
    noteBodyToPlainText('# warmup\n**ok**')

    const start = performance.now()
    const plain = noteBodyToPlainText(large)
    const elapsedMs = performance.now() - start

    expect(plain.length).toBeGreaterThan(1000)
    expect(elapsedMs).toBeLessThan(15)
  })
})
