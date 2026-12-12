// A board member row ({ profiles }) as a display name.
export function memberName(m) {
  return m.profiles?.display_name || m.profiles?.email?.split('@')[0] || ''
}
