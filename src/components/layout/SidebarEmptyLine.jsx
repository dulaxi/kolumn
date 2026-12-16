// The line under a sidebar section with no boards in it (owner, 2026-12-14).
// claude.ai's empty section, measured: 12px w435 in the heading's grey, on a
// 32px row at the heading's 10px indent, 4px lower than a list row would sit.
// A section whose boards are all pinned isn't empty, they show under Pinned
// (owner, 2026-12-15), so it says that instead of "yet".
export default function SidebarEmptyLine({ allPinned = false }) {
  return (
    <p className="flex items-center h-8 mt-1 pl-2.5 text-caption font-[450] text-[var(--text-secondary)] select-none">
      {allPinned ? 'All pinned' : 'Nothing here yet'}
    </p>
  )
}
