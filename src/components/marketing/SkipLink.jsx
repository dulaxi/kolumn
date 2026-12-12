// The "Skip to content" link every public page carries. It targets the
// <main id="main"> landmark: MarketingLayout renders that for the registry
// pages, and the landing page (which renders outside the layout) renders its
// own. Visually hidden until it takes keyboard focus.
export default function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-3 focus:py-2 focus:rounded-lg focus:border focus:border-[var(--border-focus)] focus:bg-[var(--surface-card)] focus:text-[var(--text-primary)]"
    >
      Skip to content
    </a>
  )
}
