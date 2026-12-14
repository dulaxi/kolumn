// Where a chat lives: on a board, in a project, or nowhere. Pure selectors
// over the chatStore `conversations` map (or any array of threads).

const newestFirst = (a, b) =>
  String(b.updated_at || '').localeCompare(String(a.updated_at || ''))

function chatsWhere(conversations, key, id) {
  if (!id || !conversations) return []
  return Object.values(conversations)
    .filter((c) => c[key] === id)
    .sort(newestFirst)
}

export const chatsForBoard = (conversations, boardId) =>
  chatsWhere(conversations, 'boardId', boardId)

export const chatsForProject = (conversations, projectId) =>
  chatsWhere(conversations, 'projectId', projectId)

// A project page's list (owner, 2026-12-13): the project's own chats plus
// the chats on its boards, newest first.
export function chatsInProject(conversations, projectId, boardIds = []) {
  if (!projectId || !conversations) return []
  const boards = new Set(boardIds)
  return Object.values(conversations)
    .filter((c) => c.projectId === projectId || (c.boardId && boards.has(c.boardId)))
    .sort(newestFirst)
}

// `messages` is the chatStore map `{ [threadId]: Message[] }`.
export const messageCount = (messages, id) => messages?.[id]?.length || 0
