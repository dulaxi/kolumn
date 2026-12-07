// One settings row: title (+ optional muted description) on the left,
// control on the right. Pass htmlFor when the control is a labelable input.
// `children` is optional — copy-only rows (no control) render the left
// column alone and skip the right column entirely.
export default function SettingsRow({ title, description, htmlFor, children }) {
  const Title = htmlFor ? 'label' : 'span'
  return (
    <div className="flex items-center justify-between gap-6 py-2.5 max-sm:flex-col max-sm:items-start max-sm:gap-2">
      <div className="min-w-0 flex-1">
        <Title htmlFor={htmlFor} className="block text-sm text-[var(--text-primary)]">
          {title}
        </Title>
        {description && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{description}</p>
        )}
      </div>
      {children && <div className="flex shrink-0 items-center max-sm:max-w-full">{children}</div>}
    </div>
  )
}
