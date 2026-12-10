// Section of the settings modal: a 15px w550 heading over hairline-divided
// rows, 40px between sections (claude.ai, measured 2026-12-07). The workspace
// page reuses it: `as` picks the heading level (h2 under a page h1), and an
// optional 14px muted `description` sits under the heading.
export default function SettingsSection({ title, description, as: Heading = 'h3', children }) {
  return (
    <section className="mb-10 last:mb-0">
      <Heading className={`${description ? 'mb-0.5' : 'mb-2'} text-prose leading-[inherit] font-[550] text-[var(--text-primary)]`}>{title}</Heading>
      {description && <p className="mb-2 text-body text-[var(--text-muted)]">{description}</p>}
      <div>{children}</div>
    </section>
  )
}
