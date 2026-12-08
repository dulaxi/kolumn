// Section of the settings modal: a 15px w550 heading over hairline-divided
// rows, 40px between sections (claude.ai, measured 2026-12-07).
export default function SettingsSection({ title, children }) {
  return (
    <section className="mb-10 last:mb-0">
      <h3 className="mb-2 text-[15px] font-[550] text-[var(--text-primary)]">{title}</h3>
      <div>{children}</div>
    </section>
  )
}
