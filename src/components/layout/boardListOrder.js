// How the sidebar's board list is ordered.
//
// The sort is a local view preference from settingsStore, not data — the
// same tier as pins and collapse state, so it needs no schema change.
//
// Extracted rather than left inline in Sidebar so the rules can be tested
// against the real implementation. A test that re-implements a comparator
// passes happily while the component does something else.
//
// The menu that drives this deliberately offers only what the data backs.
// "Last activity" is absent because board activity is fetched per board on
// demand, not for the list; archiving is absent because boards have no
// archived state at all. Both are decoration until that changes.

// A pinned board lives only in the Pinned section (owner, 2026-12-15;
// claude.ai: a starred chat leaves Recents), so it leaves every list here.
export function arrangeBoards(boards, { sort = 'name', pinned = [] } = {}) {
  return boards
    .filter((b) => !pinned.includes(b.id))
    .sort((a, b) => {
      if (sort === 'created') {
        // Missing created_at falls back to epoch, so a board without one sorts
        // last predictably instead of wherever the comparator happens to leave it.
        return new Date(b.created_at || 0) - new Date(a.created_at || 0)
      }
      return a.name.localeCompare(b.name)
    })
}
