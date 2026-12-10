// Article type classes shared by Prose (block bodies: blog posts, customer
// stories) and TutorialPage's react-markdown map, so the two renderers
// can't drift apart. Values: DESIGN.md §9 / claude.com articles.
export const ARTICLE = {
  h2: 'font-heading font-[425] text-hero leading-[1.3] text-[var(--text-primary)] tracking-tight mt-[34px] -mb-0.5',
  h3: 'font-heading font-[425] text-page-title leading-[1.3] text-[var(--text-primary)] tracking-tight mt-5 -mb-2',
  body: 'text-heading leading-[1.6] text-[var(--text-primary)]',
  quote: 'border-l-2 border-[var(--border-default)] pl-5 my-6 text-heading leading-[1.6] text-[var(--text-secondary)] italic',
  list: 'pl-6 flex flex-col gap-2.5 text-heading leading-[1.6] text-[var(--text-primary)] marker:text-[var(--text-muted)]',
  link: 'text-[var(--text-primary)] underline underline-offset-[3px] decoration-[var(--color-sand)] hover:decoration-[var(--text-secondary)]',
}
