// A section heading on the Projects surfaces (Projects list, project page,
// board panel): 14px / 520 / primary on a 28px row, an optional control at
// the right and an optional one-line note under it. Owner pick (Projects
// spec 2026-12-11), recorded in DESIGN.md → Font weights.
export default function SectionTitle({ children, action, description }) {
  return (
    <div className="mb-2">
      <div className="flex items-center justify-between gap-2 h-control">
        <h2 className="text-body font-[520] text-[var(--text-primary)]">{children}</h2>
        {action}
      </div>
      {description && <p className="text-caption text-[var(--text-secondary)]">{description}</p>}
    </div>
  )
}
