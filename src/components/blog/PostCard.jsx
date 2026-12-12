import { Link } from 'react-router-dom'
import DynamicIcon from '../board/DynamicIcon'
import { MEDIA_CARD, MEDIA_CARD_BODY, CONTENT_CARD_LINK, CARD_TITLE, CARD_COPY } from '../marketing/ContentCard'
import { MK_TAG } from '../marketing/articleStyles'
import { blogTagLabel } from '../../content/blog'

// Blog index + related-posts tile: a marketing content card with a picture
// well (DESIGN.md §9 Cards). The well's glyph cycles through the app's label
// palette, one Phosphor icon per post (frontmatter-equivalent `icon` field).
const WASHES = [
  { bg: 'bg-[var(--label-purple-bg)]', text: 'text-[var(--label-purple-text)]' },
  { bg: 'bg-[var(--label-blue-bg)]', text: 'text-[var(--text-accent)]' },
  { bg: 'bg-[var(--label-green-bg)]', text: 'text-[var(--label-green-text)]' },
  { bg: 'bg-[var(--label-yellow-bg)]', text: 'text-[var(--label-yellow-text)]' },
  { bg: 'bg-[var(--label-pink-bg)]', text: 'text-[var(--label-pink-text)]' },
  { bg: 'bg-[var(--accent-lime-wash)]', text: 'text-[var(--accent-lime-dark)]' },
]

export default function PostCard({ post, index = 0 }) {
  const wash = WASHES[index % WASHES.length]
  return (
    <Link to={`/blog/${post.slug}`} className={`${MEDIA_CARD} ${CONTENT_CARD_LINK}`}>
      <div className={`aspect-[3/2] ${wash.bg} flex items-center justify-center`}>
        <DynamicIcon name={post.icon} className={`w-12 h-12 ${wash.text}`} />
      </div>
      <div className={MEDIA_CARD_BODY}>
        <h3 className={`${CARD_TITLE} line-clamp-3`}>{post.title}</h3>
        <p className={`${CARD_COPY} line-clamp-2`}>{post.summary}</p>
        <span className={`${MK_TAG} mt-1`}>{blogTagLabel(post.tag)}</span>
      </div>
    </Link>
  )
}
