import { env } from './env'

// Deletes a card while the page is unloading (tab closed, reload). A normal
// supabase-js request is cancelled when the page goes away; a `keepalive`
// fetch is allowed to finish after it. Used for a blank new-task draft so it
// never survives as an "Untitled task" card.
export function deleteCardOnUnload(cardId, accessToken) {
  if (!cardId || !accessToken) return false
  try {
    fetch(`${env.supabaseUrl}/rest/v1/cards?id=eq.${encodeURIComponent(cardId)}`, {
      method: 'DELETE',
      keepalive: true,
      headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${accessToken}` },
    }).catch(() => {})
    return true
  } catch {
    return false
  }
}
