import { EditorSelection, type EditorState, type StateCommand } from '@codemirror/state'

export type InlineMarker = '**' | '*' | '~~' | '`'
export type BlockPrefix = '# ' | '- ' | '1. ' | '- [ ] '

const BLOCK_PREFIX_PATTERN = /^(?:#{1,6}\s+|-\s+\[[xX ]\]\s+|-\s+|\d+\.\s+)/

export function isMarkerActive(state: EditorState, marker: InlineMarker): boolean {
  const { from, to } = state.selection.main
  const len = marker.length
  if (from === to) {
    const before = state.sliceDoc(Math.max(0, from - len), from)
    const after = state.sliceDoc(to, Math.min(state.doc.length, to + len))
    return before === marker && after === marker
  }
  const selected = state.sliceDoc(from, to)
  if (selected.startsWith(marker) && selected.endsWith(marker) && selected.length >= len * 2) {
    return true
  }
  const before = state.sliceDoc(Math.max(0, from - len), from)
  const after = state.sliceDoc(to, Math.min(state.doc.length, to + len))
  return before === marker && after === marker
}

export function isLinePrefixActive(state: EditorState, prefix: BlockPrefix): boolean {
  const line = state.doc.lineAt(state.selection.main.from)
  if (prefix === '- [ ] ') {
    return /^-\s+\[[xX ]\]\s+/.test(line.text)
  }
  if (prefix === '1. ') {
    return /^\d+\.\s+/.test(line.text)
  }
  if (prefix === '- ') {
    return /^-\s+/.test(line.text) && !/^-\s+\[[xX ]\]\s+/.test(line.text)
  }
  return line.text.startsWith(prefix)
}

export function toggleInlineWrap(marker: InlineMarker): StateCommand {
  return ({ state, dispatch }) => {
    const len = marker.length
    const transaction = state.changeByRange((range) => {
      const { from, to } = range
      if (from === to) {
        const before = state.sliceDoc(Math.max(0, from - len), from)
        const after = state.sliceDoc(to, Math.min(state.doc.length, to + len))
        if (before === marker && after === marker) {
          return {
            changes: [
              { from: from - len, to: from, insert: '' },
              { from: to, to: to + len, insert: '' },
            ],
            range: EditorSelection.cursor(from - len),
          }
        }
        return {
          changes: { from, to, insert: `${marker}${marker}` },
          range: EditorSelection.cursor(from + len),
        }
      }

      const selected = state.sliceDoc(from, to)
      if (selected.startsWith(marker) && selected.endsWith(marker) && selected.length >= len * 2) {
        const unwrapped = selected.slice(len, selected.length - len)
        return {
          changes: { from, to, insert: unwrapped },
          range: EditorSelection.range(from, from + unwrapped.length),
        }
      }

      const before = state.sliceDoc(Math.max(0, from - len), from)
      const after = state.sliceDoc(to, Math.min(state.doc.length, to + len))
      if (before === marker && after === marker) {
        return {
          changes: [
            { from: from - len, to: from, insert: '' },
            { from: to, to: to + len, insert: '' },
          ],
          range: EditorSelection.range(from - len, to - len),
        }
      }

      return {
        changes: { from, to, insert: `${marker}${selected}${marker}` },
        range: EditorSelection.range(from + len, to + len),
      }
    })

    dispatch(state.update(transaction, { userEvent: 'input.format' }))
    return true
  }
}

export function toggleLinePrefix(prefix: BlockPrefix): StateCommand {
  return ({ state, dispatch }) => {
    const range = state.selection.main
    const startLine = state.doc.lineAt(range.from).number
    const endLine = state.doc.lineAt(range.to).number

    const changes: { from: number; to: number; insert: string }[] = []
    let allHavePrefix = true
    for (let num = startLine; num <= endLine; num++) {
      const line = state.doc.line(num)
      const hasMatch =
        prefix === '- [ ] '
          ? /^-\s+\[[xX ]\]\s+/.test(line.text)
          : prefix === '1. '
            ? /^\d+\.\s+/.test(line.text)
            : prefix === '- '
              ? /^-\s+/.test(line.text) && !/^-\s+\[[xX ]\]\s+/.test(line.text)
              : line.text.startsWith(prefix)
      if (!hasMatch) {
        allHavePrefix = false
        break
      }
    }

    for (let num = startLine; num <= endLine; num++) {
      const line = state.doc.line(num)
      const existing = line.text.match(BLOCK_PREFIX_PATTERN)?.[0] ?? ''
      if (allHavePrefix) {
        if (existing) {
          changes.push({ from: line.from, to: line.from + existing.length, insert: '' })
        }
      } else {
        const nextPrefix = prefix === '1. ' ? `${num - startLine + 1}. ` : prefix
        changes.push({
          from: line.from,
          to: line.from + existing.length,
          insert: nextPrefix,
        })
      }
    }

    dispatch(state.update({ changes, userEvent: 'input.format' }))
    return true
  }
}

export const toggleChecklistItem: StateCommand = ({ state, dispatch }) => {
  const line = state.doc.lineAt(state.selection.main.from)
  const taskMatch = line.text.match(/^(-\s+\[)([xX ])(\]\s+)/)
  if (!taskMatch) {
    return toggleLinePrefix('- [ ] ')({ state, dispatch })
  }
  const nextState = taskMatch[2] === ' ' ? 'x' : ' '
  const offset = taskMatch[1]!.length
  dispatch(
    state.update({
      changes: { from: line.from + offset, to: line.from + offset + 1, insert: nextState },
      userEvent: 'input.format',
    }),
  )
  return true
}
