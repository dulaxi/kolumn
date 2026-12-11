// Derived numbers for a project card. Pure: callers pass the id-keyed store
// maps. `boardMembers` is optional — boardSharingStore's per-board cache
// ({ [boardId]: [{ profiles: { display_name } }] }) — so no fetch happens here;
// without it `memberNames` is [].
export function projectStats(project, boards = {}, cards = {}, boardMembers = {}) {
  const projectBoards = Object.values(boards)
    .filter((b) => b.project_id === project.id)
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  const ids = new Set(projectBoards.map((b) => b.id))

  let done = 0
  let total = 0
  let lastEdited = project.updated_at
  for (const card of Object.values(cards)) {
    if (!ids.has(card.board_id)) continue
    total += 1
    if (card.completed) done += 1
    if (card.updated_at && (!lastEdited || card.updated_at > lastEdited)) lastEdited = card.updated_at
  }

  const names = []
  for (const b of projectBoards) {
    for (const m of boardMembers[b.id] || []) {
      const name = m?.profiles?.display_name
      if (name && !names.includes(name)) names.push(name)
    }
  }

  return {
    boards: projectBoards,
    boardNames: projectBoards.map((b) => b.name).join(' · '),
    done,
    total,
    lastEdited,
    memberNames: names,
  }
}

// view: 'all' | 'yours' | 'shared' | 'archived'. Everything but 'archived'
// hides archived projects.
export function filterProjects(projects, view, userId) {
  if (view === 'archived') return projects.filter((p) => p.archivedAt)
  const live = projects.filter((p) => !p.archivedAt)
  if (view === 'yours') return live.filter((p) => p.ownerId === userId)
  if (view === 'shared') return live.filter((p) => p.ownerId !== userId)
  return live
}
