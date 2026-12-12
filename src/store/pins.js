// Pins are one ordered list of { kind: 'project' | 'board', id }, in the order
// they were pinned. Pure helpers live here so the stores and components share
// one reading of the list.

export function pinnedBoardIds(pins) {
  return (pins || []).filter((p) => p.kind === 'board').map((p) => p.id)
}

// Drops pins whose target is gone, or is an archived project. `projects` and
// `boards` are the id-keyed store maps.
export function visiblePins(pins, { projects = {}, boards = {} } = {}) {
  return (pins || []).filter((p) => {
    if (p.kind === 'project') {
      const project = projects[p.id]
      return !!project && !project.archivedAt
    }
    return !!boards[p.id]
  })
}
