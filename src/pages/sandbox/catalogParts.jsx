// Layout bits shared by the catalog page. Dev-only.
export function Section({ id, title, note, children }) {
  return (
    <section id={id} data-catalog-section={id} className="scroll-mt-20 py-[var(--gap-xl)] border-t border-[var(--border-default)]">
      <h2 className="font-heading text-heading text-[var(--text-primary)]">{title}</h2>
      {note && <p className="mt-1 mb-[var(--gap-md)] text-body text-[var(--text-secondary)] max-w-prose">{note}</p>}
      {!note && <div className="mb-[var(--gap-md)]" />}
      {children}
    </section>
  )
}

export const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-[var(--gap-md)]'
export const GRID_WIDE = 'grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-[var(--gap-md)]'

// Token / class name under a sample, in JetBrains Mono.
export function Caption({ children }) {
  return <p className="mt-1.5 font-mono text-caption text-[var(--text-secondary)] break-all">{children}</p>
}

export function Sample({ token, caption, children, className = '' }) {
  return (
    <figure className={`m-0 min-w-0 ${className}`} {...(token ? { 'data-token': token } : {})}>
      {children}
      <Caption>{caption ?? token}</Caption>
    </figure>
  )
}

// A component block: one per file in components/ui/. The test keys on
// data-catalog, so a new primitive without a block fails.
export function Block({ name, note, children }) {
  return (
    <div data-catalog={name} className="py-[var(--gap-lg)] border-t border-[var(--border-subtle)] first:border-t-0">
      <h3 className="font-mono text-body font-medium text-[var(--text-primary)]">{name}</h3>
      {note && <p className="mt-1 text-footnote text-[var(--text-secondary)] max-w-prose">{note}</p>}
      <div className="mt-[var(--gap-md)] flex flex-col gap-[var(--gap-md)]">{children}</div>
    </div>
  )
}

// One labelled row of samples inside a block.
export function Demo({ label, children, className = '' }) {
  return (
    <div>
      <p className="mb-2 font-mono text-caption text-[var(--text-secondary)]">{label}</p>
      <div className={`flex flex-wrap items-center gap-[var(--gap-sm)] ${className}`}>{children}</div>
    </div>
  )
}
