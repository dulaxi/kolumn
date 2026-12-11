import { Link } from 'react-router-dom'
import ScenarioTag from './ScenarioTag'
import BoardPreview from './BoardPreview'

// Hub grid tile + "More scenarios" tile. The preview well always shows the
// story's board preview (never a logo — Kolumn has none), and ScenarioTag
// keeps the "this is illustrative, not a real customer" label visible
// wherever a story can be discovered.
export default function StoryCard({ story }) {
  return (
    <Link
      to={`/customers/${story.slug}`}
      // A marketing content card (DESIGN.md §3/§9): 24px corners and the
      // featured scenario card's hover edge and 20px body padding.
      className="group flex flex-col rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden hover:border-[var(--ink)] transition-colors duration-(--dur-hover-long)"
    >
      <div className="aspect-[16/9] bg-[var(--surface-raised)] border-b border-[var(--border-subtle)]">
        <BoardPreview columns={story.boardPreview.columns} size="sm" />
      </div>
      <div className="p-5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <ScenarioTag kind={story.kind} />
          <span className="font-mono text-micro leading-[inherit] text-[var(--text-muted)]">{story.persona}</span>
        </div>
        <h3 className="font-heading font-[425] text-heading leading-snug text-[var(--text-primary)] line-clamp-2">{story.headline}</h3>
        <p className="text-body text-[var(--text-secondary)] line-clamp-2">{story.summary}</p>
      </div>
    </Link>
  )
}
