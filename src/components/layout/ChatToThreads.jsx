import { Navigate, useParams, useLocation } from 'react-router-dom'

// Chats were renamed Threads (owner, 2026-12-13). Old /chat and /chat/:id
// links and bookmarks land on the new address, query string kept.
export default function ChatToThreads() {
  const { id } = useParams()
  const { search } = useLocation()
  return <Navigate to={`/threads${id ? `/${id}` : ''}${search}`} replace />
}
