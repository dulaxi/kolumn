// Is this person me? A ref with an id (a member) is me by id — rename- and
// namesake-proof. A ref without one (free text, a name-only list) falls back
// to a trimmed, case-insensitive match on my display name.
export function isSelf({ id, name } = {}, profile) {
  if (!profile) return false
  if (id) return id === profile.id
  const mine = profile.display_name?.trim().toLowerCase()
  return !!mine && typeof name === 'string' && name.trim().toLowerCase() === mine
}
