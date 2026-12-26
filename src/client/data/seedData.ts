import type { JournalEntry, MindMap, Note, VaultSettings } from '../../pages/types.ts'

export const DEFAULT_KEY_FINGERPRINT = 'SHA-256: 8f4a · 92d1 · 4e0b · c91e'

export const seedNotes: Note[] = [
  {
    id: 'note-spatial-memory',
    updatedAt: Date.parse('2026-12-25T14:20:00Z'),
    title: 'Spatial Memory & Retrieval',
    category: 'PERSONAL',
    date: '2026-12-25',
    color: 'primary',
    tags: ['cognitive', 'retrieval'],
    syncedMap: true,
    excerpt: 'Connecting visual landmarks in mindmaps improves recall of abstract concepts.',
    body: `# Spatial Memory & Retrieval

Linear text forces ideas into a single chronological sequence, which works well for drafting arguments but hides cross-cutting relationships. When concepts are placed on an Excalidraw canvas, relative distance and directional arrows act as spatial landmarks.

> Retrieval improves when a learner can reconstruct both the semantic category of a note and the visual neighborhood where it was recorded.

## Key principles for Khataa

- Keep individual note files atomic so they map cleanly to Excalidraw nodes.
- Keep encrypted journal entries strictly isolated so they never generate mindmap nodes.
- Group related ideas into tight clusters of 4–6 nodes to respect working memory limits.
- Pair concise prose summaries with clear directional arrows between ideas.`,
    scheduledFor: null,
  },
  {
    id: 'note-acoustics',
    updatedAt: Date.parse('2026-12-23T11:00:00Z'),
    title: 'Architectural Acoustics Notes',
    category: 'WORKSPACE',
    date: '2026-12-23',
    color: 'tertiary',
    tags: ['acoustics', 'fieldwork'],
    syncedMap: true,
    excerpt: 'Reverberation decay times in timber-lined reading rooms and quiet studios.',
    body: `# Architectural Acoustics Notes

Timber diffusion panels soften high-frequency reflections without making a room feel acoustically dead.

## Measurements

- Ceiling height 4.2m yields balanced early reflections
- Perforated oak slats absorb 500Hz–2kHz voice range
- Soft wool runners reduce footfall resonance by 9 dB

## Next questions

- Compare cedar vs ash absorption curves
- Measure background HVAC noise floor at dusk`,
    scheduledFor: null,
  },
  {
    id: 'note-cognitive-load',
    updatedAt: Date.parse('2026-12-19T16:30:00Z'),
    title: 'Cognitive Load & Chunking',
    category: 'READING',
    date: '2026-12-19',
    color: 'primary',
    tags: ['cognitive'],
    syncedMap: false,
    excerpt: 'Working memory holds roughly four structured chunks under active retrieval.',
    body: `# Cognitive Load & Chunking

Working memory is tightly bounded. Effective personal knowledge systems reduce extraneous friction by grouping related concepts into small visual neighborhoods.

## Practical tactics

- Limit active mindmap clusters to 4–6 nodes
- Write short, direct headlines for every branch
- Offload raw references to linked notes`,
    scheduledFor: null,
  },
  {
    id: 'note-kyoto-study',
    updatedAt: Date.parse('2026-12-15T09:15:00Z'),
    title: 'Kyoto Temple Courtyard Study',
    category: 'READING',
    date: '2026-12-15',
    color: 'tertiary',
    tags: ['fieldwork', 'acoustics'],
    syncedMap: false,
    excerpt: 'Field measurements on gravel acoustics and shaded courtyard thresholds.',
    body: `# Kyoto Temple Courtyard Study

Raked gravel diffuses low rain sounds across enclosed garden walls, creating a calm acoustic boundary between street noise and interior tatami spaces.

## Observations

- Deep eaves frame light transitions gradually
- Gravel pitch alters walking cadence naturally`,
    scheduledFor: null,
  },
]

export const seedMaps: MindMap[] = [
  {
    id: 'map-thesis',
    title: 'Thesis Concept Map',
    updatedAt: Date.parse('2026-12-25T15:00:00Z'),
    kind: 'standalone',
    elements: [],
    appState: { viewBackgroundColor: '#F8F5FF' },
    files: {},
  },
  {
    id: 'map-q1-synthesis',
    title: 'Q1 Reading Synthesis',
    updatedAt: Date.parse('2026-12-22T10:30:00Z'),
    kind: 'standalone',
    elements: [],
    appState: { viewBackgroundColor: '#F8F5FF' },
    files: {},
  },
  {
    id: 'map-spatial-memory',
    title: 'Spatial Memory & Retrieval',
    updatedAt: Date.parse('2026-12-25T14:20:00Z'),
    kind: 'synced',
    sourceNoteId: 'note-spatial-memory',
    elements: [],
    appState: { viewBackgroundColor: '#F8F5FF' },
    files: {},
  },
  {
    id: 'map-acoustics',
    title: 'Acoustics Research',
    updatedAt: Date.parse('2026-12-23T11:00:00Z'),
    kind: 'synced',
    sourceNoteId: 'note-acoustics',
    elements: [],
    appState: { viewBackgroundColor: '#F8F5FF' },
    files: {},
  },
]

export const seedJournalEntries: JournalEntry[] = [
  {
    id: 'journal-dec-25',
    title: 'Evening Reflection — Dec 25',
    createdAt: '2026-12-25 · 21:40',
    updatedAt: '2026-12-25 · 21:40',
    encrypted: false,
    plainBody: `Spent two quiet hours reorganizing the thesis concept map after finishing the Kyoto acoustics notes. Seeing the spatial cluster around retrieval landmarks made it obvious that the literature review was missing a section on environmental cues.

Keeping personal reflections encrypted inside the same workspace removes the temptation to self-censor. Tomorrow morning I will lock this entry before exporting the public notes bundle.`,
    keyFingerprint: DEFAULT_KEY_FINGERPRINT,
  },
  {
    id: 'journal-dec-24',
    title: 'Year-End Commitments',
    createdAt: '2026-12-24 · 22:10',
    updatedAt: '2026-12-24 · 22:10',
    encrypted: false,
    plainBody: `Three quiet principles for deep research in the coming year: protect morning writing blocks, draw concepts visually before finalizing outlines, and keep honest private notes separate from public drafts.`,
    keyFingerprint: DEFAULT_KEY_FINGERPRINT,
  },
]

export const defaultVaultSettings: VaultSettings = {
  autoLockMinutes: 15,
  encryptByDefault: true,
  hideEncryptedTitles: false,
  keyFingerprint: DEFAULT_KEY_FINGERPRINT,
  recoveryPhraseVerified: false,
  displayName: 'Maya Lin',
  email: 'maya@khataa.studio',
}
