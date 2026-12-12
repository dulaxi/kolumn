import { Link } from 'react-router-dom'
import ScenarioTag from './ScenarioTag'
import BoardPreview from './BoardPreview'
import { MEDIA_CARD, MEDIA_CARD_BODY, CONTENT_CARD_LINK, CARD_TITLE, CARD_COPY } from '../marketing/ContentCard'

// Hub grid tile + "More scenarios" tile: a marketing content card with a
// picture well (DESIGN.md §9 Cards). The well always shows the story's board
// preview (never a logo — Kolumn has none), and ScenarioTag keeps the "this
// is illustrative, not a real customer" label visible wherever a story can
// be discovered.
export default function StoryCard({ story }) {
  return (
    <Link to={`/customers/${story.slug}`} className={`${MEDIA_CARD} ${CONTENT_CARD_LINK}`}>
      <div className="aspect-[16/9] bg-[var(--surface-raised)] border-b border-[var(--border-subtle)]">
        <BoardPreview columns={story.boardPreview.columns} size="sm" />
      </div>
      <div className={MEDIA_CARD_BODY}>
        <div className="flex flex-wrap items-center gap-2">
          <ScenarioTag kind={story.kind} />
          <span className="font-mono text-caption text-[var(--text-secondary)]">{story.persona}</span>
        </div>
        <h3 className={`${CARD_TITLE} line-clamp-2`}>{story.headline}</h3>
        <p className={`${CARD_COPY} line-clamp-2`}>{story.summary}</p>
      </div>
    </Link>
  )
}
