import type { MindMap } from '../types'

export default function MapPreview({
  mindMap,
  onOpen,
}: {
  mindMap?: MindMap
  onOpen?: (mindMap: MindMap) => void
}) {
  if (mindMap?.thumbnail) {
    return (
      <button
        type="button"
        className="map-preview map-preview-button"
        aria-label={`Open mind map ${mindMap.title}`}
        onClick={() => onOpen?.(mindMap)}
      >
        <img className="map-preview-thumb" src={mindMap.thumbnail} alt={mindMap.title} />
        <span className="map-caption">{mindMap.title}</span>
      </button>
    )
  }

  return (
    <section
      className="map-preview"
      onClick={() => mindMap && onOpen?.(mindMap)}
      role={mindMap && onOpen ? 'button' : undefined}
      tabIndex={mindMap && onOpen ? 0 : undefined}
      onKeyDown={(event) => {
        if (mindMap && onOpen && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onOpen(mindMap)
        }
      }}
    >
      <div className="map-lines">
        <span className="branch branch-one" />
        <span className="branch branch-two" />
        <span className="branch branch-three" />
        <span className="branch branch-four" />
        <b className="map-node node-center">{mindMap?.title ?? 'Next chapter'}</b>
        <b className="map-node node-a">What matters?</b>
        <b className="map-node node-b">Small experiments</b>
        <b className="map-node node-c">Make space</b>
        <b className="map-node node-d">Keep learning</b>
      </div>
      <span className="map-caption">A few ideas, taking shape.</span>
    </section>
  )
}
