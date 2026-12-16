// Mirrors src/lib/agentKeys.js — the app hashes at creation, this hashes on every call.

export async function hashAgentKey(key: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

const KEY_RE = /^kol_[A-Za-z0-9_-]{43}$/

export function bearerKey(req: Request): string | null {
  const m = /^Bearer (\S+)$/.exec(req.headers.get("Authorization") ?? "")
  return m && KEY_RE.test(m[1]) ? m[1] : null
}
