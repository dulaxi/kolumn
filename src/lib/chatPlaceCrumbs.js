import { createElement } from 'react'
import DynamicIcon from '../components/board/DynamicIcon'

const NONE = { items: [], backTo: null }

// The chat page's breadcrumb: where a chat lives, and the way back to it.
// - Board chat (board visible): [project?] / board / title. backTo reopens
//   the board's panel peeking this chat. The project crumb appears only if
//   the board has a project_id AND that project is in the store.
// - Project chat (project visible): project / title, no backTo.
// - Anything else (no place, or a place you can't see): nothing.
// `boards` / `projects` are the id-keyed store maps. `onBack` is the board
// crumb's click; `onNavigate(href)` routes the project crumb in-app.
export function placeCrumbs(thread, { boards = {}, projects = {} } = {}, { onBack, onNavigate } = {}) {
  if (!thread) return NONE
  const title = { label: thread.title }
  const projectCrumb = (project) => {
    const href = `/projects/${project.id}`
    return {
      label: project.name,
      href,
      onClick: (e) => {
        if (!onNavigate) return
        e.preventDefault()
        onNavigate(href)
      },
    }
  }

  if (thread.boardId) {
    const board = boards[thread.boardId]
    if (!board) return NONE
    const project = board.project_id ? projects[board.project_id] : null
    const boardLabel = createElement(
      'span',
      { className: 'inline-flex min-w-0 items-center gap-1.5' },
      createElement(DynamicIcon, { name: board.icon || 'cards-three', className: 'w-4 h-4 shrink-0' }),
      createElement('span', { className: 'truncate' }, board.name),
    )
    return {
      items: [...(project ? [projectCrumb(project)] : []), { label: boardLabel, onClick: onBack }, title],
      backTo: `/boards?board=${thread.boardId}&panel=1&thread=${thread.id}`,
    }
  }

  if (thread.projectId) {
    const project = projects[thread.projectId]
    if (!project) return NONE
    return { items: [projectCrumb(project), title], backTo: null }
  }

  return NONE
}

// The way back's motion marker: JSON `{ threadId, explicit? }` in
// sessionStorage (it never outlives the tab).
// - The chat page writes `{ threadId }` when it mounts for a board chat
//   opened from the board panel's peek: the entry behind it is that board,
//   so a browser Back (a POP) is a way back. It must be down before the
//   board renders; a popstate listener is too late (React 19 renders the
//   router's transition before a later listener runs).
// - Esc and the board crumb write `{ threadId, explicit: true }` before
//   navigating (a push from a deep link counts too).
// - The board panel, mounting on that thread's peek, plays its shrink if
//   `explicit` or the navigation was a POP, then always clears the marker.
export const RETURNING_FROM_CHAT_KEY = 'kolumn:returning-from-chat'

export function markReturningFromChat(threadId, { explicit = false } = {}) {
  const value = explicit ? { threadId, explicit: true } : { threadId }
  try { sessionStorage.setItem(RETURNING_FROM_CHAT_KEY, JSON.stringify(value)) } catch { /* storage off */ }
}

export function readReturningFromChat() {
  try {
    const value = JSON.parse(sessionStorage.getItem(RETURNING_FROM_CHAT_KEY))
    return value && typeof value.threadId === 'string' ? value : null
  } catch {
    return null
  }
}

export function clearReturningFromChat() {
  try { sessionStorage.removeItem(RETURNING_FROM_CHAT_KEY) } catch { /* storage off */ }
}
