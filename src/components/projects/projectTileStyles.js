// The project tiles (ProjectCard, ProjectBoardCard) wear the kanban card's
// face (Projects spec 2026-12-11) and follow its keyboard rule (DESIGN.md §4
// "Board card"): the tile is a <div>, a full-size open button sits first
// under the content, controls are `relative` to paint above it, and the
// tile draws that button's 2px inset focus outline.
export const PROJECT_TILE =
  'group relative p-[var(--pad-lg)] flex flex-col gap-3 rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-page)] ' +
  'hover:bg-[var(--surface-card)] hover:border-[var(--ink-soft)] cursor-pointer ' +
  'transition-[background-color,border-color,outline-color] duration-[var(--dur-hover)] ease-hover ' +
  'has-[[data-card-open]:focus-visible]:outline-2 has-[[data-card-open]:focus-visible]:-outline-offset-2 ' +
  'has-[[data-card-open]:focus-visible]:outline-[var(--border-focus)]'
export const PROJECT_TILE_OPEN = 'absolute inset-0 rounded-2xl cursor-pointer outline-none'
