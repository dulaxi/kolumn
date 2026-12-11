// One selection at a time. Given where the user is, which single sidebar row
// carries mauve-cream? Pure, so Sidebar and its tests share one reading.
//
//   /projects/:id, project pinned   -> the pinned row (the Projects nav goes plain)
//   /projects/:id, not pinned, or /projects -> the Projects nav row
//   /boards with an active board    -> that board. A pinned board shows in both
//                                      Pinned and Boards; it is the same board,
//                                      so both rows light.
//   anything else                   -> nothing
export function selectedRow({ pathname, activeBoardId, pins }) {
  const project = /^\/projects\/([^/]+)/.exec(pathname || '')
  if (project) {
    const id = decodeURIComponent(project[1])
    const pinned = (pins || []).some((p) => p.kind === 'project' && p.id === id)
    return pinned ? { kind: 'pin', id } : { kind: 'nav', id: 'projects' }
  }
  if (pathname === '/projects') return { kind: 'nav', id: 'projects' }
  if (pathname?.startsWith('/boards') && activeBoardId && activeBoardId !== '__all__') {
    return { kind: 'board', id: activeBoardId }
  }
  return null
}
