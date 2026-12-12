import { useMemo, useState } from 'react'
import { Article, Bug } from '@phosphor-icons/react'
import MarketingHero from '../../components/marketing/MarketingHero'
import ClosingCta from '../../components/marketing/ClosingCta'
import SegmentedControl from '../../components/ui/SegmentedControl'
import ChangelogEntryRow from '../../components/changelog/ChangelogEntryRow'
import { CHANGELOG_ENTRIES, CHANGELOG_TAGS, changelogMonthGroups } from '../../content/changelog'

// /changelog — single page, entries are anchors (/changelog#<id>). Spec:
// docs/superpowers/specs/marketing/changelog.md §3. Every entry is a real,
// dated, user-facing change verified against `git log --oneline` before it
// shipped — see the source-of-truth comment at the top of
// src/content/changelog.js. No version numbers: Kolumn is a web app, and
// the version you have is the one that's live.

const SECTION = 'page-container'
const CHIP_OPTIONS = [{ value: 'all', label: 'All' }, ...CHANGELOG_TAGS.map((t) => ({ value: t.id, label: t.label }))]

export default function ChangelogPage() {
  const [tag, setTag] = useState('all')
  const latest = CHANGELOG_ENTRIES[0]

  const filtered = useMemo(
    () => (tag === 'all' ? CHANGELOG_ENTRIES : CHANGELOG_ENTRIES.filter((e) => e.tag === tag)),
    [tag],
  )
  const groups = useMemo(() => {
    const all = changelogMonthGroups()
    if (tag === 'all') return all
    return all.map((g) => ({ ...g, entries: g.entries.filter((e) => e.tag === tag) })).filter((g) => g.entries.length > 0)
  }, [tag])

  return (
    <>
      <MarketingHero
        align="left"
        size="title"
        title="Changelog"
        lead="Every change you’d notice, dated and tagged. No version numbers — Kolumn is a web app; the version you have is the one that’s live."
        aside={
          <dl className="font-mono text-caption lg:w-90 flex flex-col">
            <div className="flex items-center justify-between gap-4 py-2.5 border-t border-[var(--border-subtle)]">
              <dt className="flex items-center gap-2 text-[var(--text-primary)]"><Article size={14} /> Longer write-ups</dt>
              <dd className="text-[var(--text-muted)]">/blog</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5 border-t border-b border-[var(--border-subtle)]">
              <dt className="flex items-center gap-2 text-[var(--text-primary)]"><Bug size={14} /> Something broken?</dt>
              <dd className="text-[var(--text-muted)]">/security</dd>
            </div>
          </dl>
        }
      />

      <section className={`${SECTION} py-10 border-b border-[var(--border-subtle)]`}>
        <p className="font-mono text-caption text-[var(--text-muted)] mb-4">Latest</p>
        <h2 className="sr-only">Latest change</h2>
        <ChangelogEntryRow entry={latest} large anchor={false} />
      </section>

      <section className={`${SECTION} pb-(--section-gap)`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-10 mb-2">
          <h2 className="font-heading font-[425] text-page-title text-[var(--text-primary)] tracking-tight">All changes</h2>
          <SegmentedControl ariaLabel="Filter by type" options={CHIP_OPTIONS} value={tag} onChange={setTag} />
        </div>
        <div className="max-w-[880px]">
          {groups.map((group) => (
            <div key={group.key}>
              <p className="font-mono text-caption uppercase tracking-wide text-[var(--text-muted)] pt-8 pb-2">{group.label}</p>
              {group.entries.map((entry) => (
                <ChangelogEntryRow key={`${entry.date}-${entry.title}`} entry={entry} />
              ))}
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-body text-[var(--text-secondary)] py-8">Nothing tagged that way yet.</p>
          )}
        </div>
      </section>

      <ClosingCta
        title="See it on a board."
        lead="Everything above is live now. Open a board and try the latest."
        primary={{ label: 'Start free', to: '/onboarding' }}
        secondary={{ label: 'Read the blog', to: '/blog' }}
      />
    </>
  )
}
