export interface AutoMapNode {
  id: string
  label: string
  kind: 'root' | 'section' | 'bullet' | 'quote'
  parentId: string | null
  x: number
  y: number
}

export interface AutoMapEdge {
  from: string
  to: string
}

export interface AutoMapGraph {
  nodes: AutoMapNode[]
  edges: AutoMapEdge[]
}

/**
 * Deterministic Markdown-to-Mindmap layout generator for live Excalidraw preview.
 * Extracts headings, bullets, and blockquotes into a calm spatial hierarchy.
 */
export function deriveAutoMapFromNote(title: string, body: string): AutoMapGraph {
  const rootLabel = title.trim() || 'Untitled note'
  const nodes: AutoMapNode[] = [
    { id: 'root', label: rootLabel, kind: 'root', parentId: null, x: 340, y: 40 },
  ]
  const edges: AutoMapEdge[] = []

  const lines = body.split(/\r?\n/)
  let activeSectionId = 'root'
  const sections: Array<{ id: string; label: string; children: Array<{ label: string; kind: 'bullet' | 'quote' }> }> = []

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue

    if (line.startsWith('## ') || line.startsWith('### ')) {
      const label = line.replace(/^#{2,3}\s+/, '').trim()
      if (!label) continue
      const id = `sec-${sections.length + 1}`
      sections.push({ id, label, children: [] })
      activeSectionId = id
      continue
    }

    if (line.startsWith('> ')) {
      const label = line.replace(/^>\s+/, '').trim().slice(0, 96)
      if (!label) continue
      if (sections.length === 0) {
        sections.push({ id: 'sec-1', label: 'Key insight', children: [{ label, kind: 'quote' }] })
        activeSectionId = 'sec-1'
      } else {
        sections[sections.length - 1]!.children.push({ label, kind: 'quote' })
      }
      continue
    }

    if (/^(?:[-*+]|\d+\.)\s+/.test(line)) {
      const label = line.replace(/^(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/, '').trim().slice(0, 96)
      if (!label) continue
      if (sections.length === 0) {
        sections.push({ id: 'sec-1', label: 'Key points', children: [] })
        activeSectionId = 'sec-1'
      }
      const target = sections.find((s) => s.id === activeSectionId) ?? sections[sections.length - 1]!
      target.children.push({ label, kind: 'bullet' })
    }
  }

  const colCount = Math.max(1, sections.length)
  const canvasWidth = Math.max(760, colCount * 280)
  nodes[0]!.x = Math.round(canvasWidth / 2 - 120)

  sections.forEach((section, secIndex) => {
    const colWidth = canvasWidth / colCount
    const sx = Math.round(colWidth * secIndex + colWidth / 2 - 105)
    const sy = 152
    nodes.push({ id: section.id, label: section.label, kind: 'section', parentId: 'root', x: sx, y: sy })
    edges.push({ from: 'root', to: section.id })

    section.children.forEach((child, childIndex) => {
      const cid = `${section.id}-c${childIndex + 1}`
      const cy = sy + 96 + childIndex * 76
      nodes.push({
        id: cid,
        label: child.label,
        kind: child.kind,
        parentId: section.id,
        x: sx,
        y: cy,
      })
      edges.push({ from: section.id, to: cid })
    })
  })

  return { nodes, edges }
}
