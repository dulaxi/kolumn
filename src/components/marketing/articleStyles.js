// The one article scale (DESIGN.md §9 Articles): blog posts, customer
// stories (Prose blocks), tutorials and support articles (markdown, via
// ArticleMarkdown) and legal documents all take these classes, so the
// renderers can't drift apart. Values: DESIGN.md §9 / claude.com articles.
//
// `flow` is the article column's rhythm: blocks 20px apart (gap-5). The
// heading margins are the measured margin minus that gap, so h2 / h3 carry a
// small negative bottom margin to land 18px / 12px above their first
// paragraph ("gap-5 compensation", recorded in §9).
export const ARTICLE = {
  column: 'w-full max-w-[640px] mx-auto',
  flow: 'flex flex-col gap-5',
  h2: 'font-heading font-[425] text-hero text-[var(--text-primary)] tracking-tight mt-8 -mb-0.5 scroll-mt-(--mk-nav-h)',
  h3: 'font-heading font-[425] text-page-title text-[var(--text-primary)] tracking-tight mt-5 -mb-2',
  body: 'text-heading text-[var(--text-primary)]',
  strong: 'font-semibold text-[var(--text-primary)]',
  // Pull quote (owner pick 2026-12-12: kept): a 2px rule, secondary italic.
  quote: 'border-l-2 border-[var(--border-default)] pl-5 my-6 text-heading text-[var(--text-secondary)] italic',
  list: 'pl-6 flex flex-col gap-2.5 text-heading text-[var(--text-primary)] marker:text-[var(--text-muted)]',
  link: 'text-[var(--text-primary)] underline underline-offset-[3px] decoration-[var(--color-sand)] hover:decoration-[var(--text-secondary)]',
}

// A tag or meta chip on a marketing page: 6px, never a pill (DESIGN.md §9).
export const MK_TAG =
  'font-mono text-micro leading-[inherit] h-6 px-2 inline-flex items-center gap-1.5 w-fit rounded-md border border-[var(--border-default)] text-[var(--text-secondary)]'
