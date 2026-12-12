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

// `messages` is the chatStore map `{ [threadId]: Message[] }`.
export const messageCount = (messages, id) => messages?.[id]?.length || 0
