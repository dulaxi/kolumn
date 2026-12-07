// Section of the settings modal: a 15px w550 heading over undivided rows
// (claude.ai structure, 2026-12-07). Spacing alone carries the structure.
export default function SettingsSection({ title, children }) {
  return (
    <section className="mb-8 last:mb-0">
      <h3 className="mb-2 text-[15px] font-[550] text-[var(--text-primary)]">{title}</h3>
      <div>{children}</div>
    </section>
  )
}
