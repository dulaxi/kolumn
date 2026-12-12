import { Link } from 'react-router-dom'
import { Sparkle, Crown } from '@phosphor-icons/react'
import { MEDIA_CARD, MEDIA_CARD_BODY, CONTENT_CARD_LINK, CARD_TITLE, CARD_COPY } from '../marketing/ContentCard'

// Tutorials hub + article "Next up" tile: a marketing content card with a
// picture well (DESIGN.md §9 Cards). The well rotates through the app's own
// label-palette washes (never lime as a fill on something clickable — lime
// is a state color only).
const WASHES = ['bg-[var(--accent-lime-wash)]', 'bg-[var(--label-blue-bg)]', 'bg-[var(--label-purple-bg)]']

export default function TutorialCard({ tutorial, index = 0 }) {
  const wash = WASHES[index % WASHES.length]
  return (
    <Link to={`/tutorials/${tutorial.slug}`} className={`${MEDIA_CARD} ${CONTENT_CARD_LINK}`}>
      <div className={`aspect-[2.73/1] ${wash} flex items-center justify-center`}>
        <Sparkle size={32} className="text-[var(--text-secondary)]" aria-hidden="true" />
      </div>
      <div className={MEDIA_CARD_BODY}>
        <h3 className={CARD_TITLE}>{tutorial.title}</h3>
        <p className={`${CARD_COPY} line-clamp-2`}>{tutorial.summary}</p>
        <div className="font-mono text-caption text-[var(--text-secondary)] mt-1 flex items-center gap-1.5">
          {tutorial.tier === 'pro' ? <Crown size={16} aria-hidden="true" /> : <Sparkle size={16} aria-hidden="true" />}
          <span>
            {tutorial.tier === 'pro' ? 'Pro' : 'Free'}
            {tutorial.minutes != null && ` · ${tutorial.minutes} min`}
          </span>
        </div>
      </div>
    </Link>
  )
}
