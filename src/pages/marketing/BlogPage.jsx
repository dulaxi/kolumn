import { useMemo, useState } from 'react'
import MarketingHero from '../../components/marketing/MarketingHero'
import ClosingCta from '../../components/marketing/ClosingCta'
import MarketingSection from '../../components/marketing/MarketingSection'
import FilteredEmpty from '../../components/marketing/FilteredEmpty'
import SegmentedControl from '../../components/ui/SegmentedControl'
import PostCard from '../../components/blog/PostCard'
import { BLOG_POSTS, BLOG_TAGS } from '../../content/blog'

// /blog — the index. Spec: docs/superpowers/specs/marketing/blog.md §3.
// Left-aligned hero with a lead, like every resource page (DESIGN.md §9,
// owner pick 2026-12-12). Static: no auth.

const CHIP_OPTIONS = [{ value: 'all', label: 'All' }, ...BLOG_TAGS.map((t) => ({ value: t.id, label: t.label }))]

export default function BlogPage() {
  const [tag, setTag] = useState('all')

  const visible = useMemo(
    () => (tag === 'all' ? BLOG_POSTS : BLOG_POSTS.filter((p) => p.tag === tag)),
    [tag],
  )

  return (
    <>
      <MarketingHero
        align="left"
        title="Notes from building a kanban that stayed a kanban."
        lead="What we build, why it works the way it does, and what we learned on the way."
      />

      <MarketingSection>
        <h2 className="sr-only">Posts</h2>
        <div className="mb-8">
          <SegmentedControl ariaLabel="Filter by topic" options={CHIP_OPTIONS} value={tag} onChange={setTag} />
        </div>
        {visible.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((post, i) => (
              <PostCard key={post.slug} post={post} index={i} />
            ))}
          </div>
        ) : (
          <FilteredEmpty title="No posts on that topic yet." onShowAll={() => setTag('all')} />
        )}
      </MarketingSection>

      <ClosingCta
        title="Try the thing the posts are about."
        lead="Free to start. Twenty AI messages a day, every board feature, no card required."
        primary={{ label: 'Start a board', to: '/onboarding' }}
        secondary={{ label: 'See pricing', to: '/pricing' }}
      />
    </>
  )
}
