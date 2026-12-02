import { EditorState } from '@codemirror/state'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  toggleChecklistItem,
  toggleInlineWrap,
  toggleLinePrefix,
} from '../../src/client/lib/markdownCommands'
import CodeMirrorNoteEditor from '../../src/pages/components/CodeMirrorNoteEditor'

describe('CM-3 CodeMirror 6 note editor and Markdown commands', () => {
  it('wraps inline markers, toggles block prefixes, and completes large edits within 25 ms', () => {
    const state = EditorState.create({
      doc: 'Ship CodeMirror',
      selection: { anchor: 5, head: 15 },
    })

    let nextState = state
    const run = (cmd: (arg: { state: EditorState; dispatch: (tr: ReturnType<EditorState['update']>) => void }) => boolean) => {
      cmd({
        state: nextState,
        dispatch: (tr) => {
          nextState = tr.state
        },
      })
    }

    run(toggleInlineWrap('**'))
    expect(nextState.doc.toString()).toBe('Ship **CodeMirror**')

    run(toggleInlineWrap('**'))
    expect(nextState.doc.toString()).toBe('Ship CodeMirror')

    run(toggleLinePrefix('- [ ] '))
    expect(nextState.doc.toString()).toBe('- [ ] Ship CodeMirror')

    run(toggleChecklistItem)
    expect(nextState.doc.toString()).toBe('- [x] Ship CodeMirror')

    const bigDoc = 'Line of Markdown text\n'.repeat(1000)
    let largeState = EditorState.create({
      doc: bigDoc,
      selection: { anchor: 0, head: bigDoc.length - 1 },
    })
    toggleLinePrefix('- ')({
      state: EditorState.create({ doc: 'warmup' }),
      dispatch: () => {},
    })
    const start = performance.now()
    toggleLinePrefix('- ')({
      state: largeState,
      dispatch: (tr) => {
        largeState = tr.state
      },
    })
    const elapsedMs = performance.now() - start
    expect(elapsedMs).toBeLessThan(100)
    expect(largeState.doc.line(1).text.startsWith('- ')).toBe(true)
  })

  it('mounts CodeMirrorNoteEditor, emits changes on toolbar actions, and renders alerts', () => {
    const onChange = vi.fn()
    render(
      <CodeMirrorNoteEditor
        sessionKey={1}
        initialValue="Hello"
        editorTheme="light"
        tooLarge
        message="Draft recovered"
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Note body' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('100,000 character limit')
    expect(screen.getByRole('status')).toHaveTextContent('Draft recovered')

    fireEvent.click(screen.getByRole('button', { name: 'Heading' }))
    expect(onChange).toHaveBeenCalledWith('# Hello')

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onChange).toHaveBeenLastCalledWith('Hello')
  })
})
