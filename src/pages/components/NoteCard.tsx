import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { Note } from '../types'

export default function NoteCard({ note, canManage, onDelete, onShare, onEdit }: { note: Note; canManage: boolean; onDelete: (id: string) => void; onShare: () => void; onEdit: (note: Note) => void }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: MouseEvent) => { if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  const editFromCard = () => { if (canManage) onEdit(note) }
  const editFromKeyboard = (event: ReactKeyboardEvent<HTMLElement>) => { if (canManage && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); editFromCard() } }
  return <article className={`note-card ${note.color}`} tabIndex={canManage ? 0 : undefined} aria-label={canManage ? `Edit ${note.title}` : undefined} onClick={(event) => { if (canManage && !(event.target instanceof Node && menuRef.current?.contains(event.target))) editFromCard() }} onKeyDown={editFromKeyboard}><div className="note-meta"><span>{note.category}</span>{canManage && <div className="note-menu-wrap" ref={menuRef}><button className="note-menu-trigger" aria-label={`Actions for ${note.title}`} aria-haspopup="menu" aria-expanded={open} onClick={(event) => { event.stopPropagation(); setOpen(!open) }}>···</button>{open && <div className="note-actions-menu" role="menu"><button role="menuitem" onClick={(event) => { event.stopPropagation(); onDelete(note.id); setOpen(false) }}>Delete</button><button role="menuitem" onClick={(event) => { event.stopPropagation(); setOpen(false); onShare() }}>Share</button></div>}</div>}</div><h3>{note.title}</h3><p>{note.excerpt}</p><div className="note-footer"><span className="note-date">◷ &nbsp;{note.date}</span><span className="note-link">↗</span></div></article>
}
