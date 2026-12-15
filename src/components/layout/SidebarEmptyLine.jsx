// The line under a sidebar section with no boards in it (owner, 2026-12-14).
// claude.ai's empty section, measured: 12px w435 in the heading's grey, on a
// 32px row at the heading's 10px indent, 4px lower than a list row would sit.
// Under the "Pinned only" filter the section may hold boards that are just
// hidden, so it says that instead of "yet".
export default function SidebarEmptyLine({ show }) {
  return (
    <p className="flex items-center h-8 mt-1 pl-2.5 text-caption font-[450] text-[var(--text-secondary)] select-none">
      {show === 'pinned' ? 'No pinned boards' : 'Nothing here yet'}
    </p>
  )
}
