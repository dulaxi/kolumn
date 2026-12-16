// Ownership checks over rows the handlers fetched. Pure. The function runs with
// the service role, so these checks (plus the handlers' user/owner filters) are
// the security boundary: a key may change only boards made by one of its
// user's sessions, and the cards on them. Anything else answers "Not found",
// never revealing whether the id exists.

export type Verdict = { ok: true } | { ok: false; message: string }

export const NOT_FOUND = "Not found"
export const BOARD_ARCHIVED = "That board was archived in Kolumn"

type SessionRow = { id: string; user_id?: string }
type BoardRow = { id: string; agent_session_id: string | null; archived_at: string | null }
type CardRow = { id: string; board_id: string; archived?: boolean | null }
type ProjectRow = { id: string; owner_id: string; archived_at?: string | null }

const OK: Verdict = { ok: true }
const notFound = (): Verdict => ({ ok: false, message: NOT_FOUND })

// sessionsOfUser must already be limited to the key's user.
export function canWriteBoard(board: BoardRow | null | undefined, sessionsOfUser: SessionRow[]): Verdict {
  if (!board || !board.agent_session_id) return notFound()
  if (!sessionsOfUser.some((s) => s.id === board.agent_session_id)) return notFound()
  if (board.archived_at) return { ok: false, message: BOARD_ARCHIVED }
  return OK
}

export function canWriteCard(
  card: CardRow | null | undefined,
  board: BoardRow | null | undefined,
  sessionsOfUser: SessionRow[],
): Verdict {
  if (!card || card.archived || !board || card.board_id !== board.id) return notFound()
  return canWriteBoard(board, sessionsOfUser)
}

export function canUseSession(session: SessionRow | null | undefined, userId: string): Verdict {
  return session && session.user_id === userId ? OK : notFound()
}

// An archived project reads as missing.
export function canUseProject(project: ProjectRow | null | undefined, userId: string): Verdict {
  return project && project.owner_id === userId && !project.archived_at ? OK : notFound()
}
