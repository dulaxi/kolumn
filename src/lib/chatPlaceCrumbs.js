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
      backTo: `/boards?board=${thread.boardId}&panel=1&chat=${thread.id}`,
    }
  }

  if (thread.projectId) {
    const project = projects[thread.projectId]
    if (!project) return NONE
    return { items: [projectCrumb(project), title], backTo: null }
  }

  return NONE
}

// The way back's motion marker. The chat page sets it (to its thread id) as
// it unmounts, whichever way you leave: Esc, the board crumb or the browser's
// Back. The board panel reads it when it mounts peeking that thread, plays
// its shrink, and clears it. sessionStorage, so it never outlives the tab.
export const RETURNING_FROM_CHAT_KEY = 'kolumn:returning-from-chat'

export function markReturningFromChat(threadId) {
  try { sessionStorage.setItem(RETURNING_FROM_CHAT_KEY, threadId) } catch { /* storage off */ }
}

export function readReturningFromChat() {
  try { return sessionStorage.getItem(RETURNING_FROM_CHAT_KEY) } catch { return null }
}

export function clearReturningFromChat() {
  try { sessionStorage.removeItem(RETURNING_FROM_CHAT_KEY) } catch { /* storage off */ }
}
