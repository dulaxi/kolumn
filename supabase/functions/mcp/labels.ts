// Card labels for the agent tools: a card's label texts become rows in the
// board's `labels` table (reusing an existing one, case-insensitively) and
// `card_labels` links. A new label's colour is derived from its text, so the
// same word is always the same colour; paths ("src/pricing", "index.css") are
// gray. An existing label's colour is never changed.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2"

export type LabelColor = "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "gray"

const HASHED: LabelColor[] = ["red", "orange", "yellow", "green", "blue", "purple", "pink"]

export const isPathLabel = (text: string): boolean => text.includes("/") || text.includes(".")

export function labelColor(text: string): LabelColor {
  if (isPathLabel(text)) return "gray"
  let h = 0
  for (const ch of text.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return HASHED[h % HASHED.length]
}

type Admin = SupabaseClient

async function ok<T>(q: PromiseLike<{ data: unknown; error: { message: string } | null }>, what: string): Promise<T> {
  const { data, error } = await q
  if (error) throw new Error(`${what}: ${error.message}`)
  return data as T
}

// Makes `texts` the card's labels (replacing the old set). The card must be on
// `boardId`: labels are only ever read and created on that board. Returns the
// texts as stored (an existing label keeps its own casing). If another writer
// creates one of the new labels between the read and the insert (the unique
// index labels_board_text_lower_uq says so), the board's labels are read again
// and the plan redone, once.
export async function syncCardLabels(admin: Admin, boardId: string, cardId: string, texts: string[]): Promise<string[]> {
  const wanted: string[] = []
  for (const raw of texts) {
    const t = raw.trim()
    if (t && !wanted.some((w) => w.toLowerCase() === t.toLowerCase())) wanted.push(t)
  }

  let plan = planLabels(boardId, wanted, await loadBoardLabels(admin, boardId))
  if (plan.fresh.length) {
    const { error } = await admin.from("labels").insert(plan.fresh)
    if (error?.code === UNIQUE_VIOLATION) {
      plan = planLabels(boardId, wanted, await loadBoardLabels(admin, boardId))
      if (plan.fresh.length) await ok(admin.from("labels").insert(plan.fresh), "create labels")
    } else if (error) {
      throw new Error(`create labels: ${error.message}`)
    }
  }
  const { ids, stored } = plan
  await ok(admin.from("card_labels").delete().eq("card_id", cardId), "clear card labels")
  if (ids.length) await ok(admin.from("card_labels").insert(ids.map((label_id) => ({ card_id: cardId, label_id }))), "link card labels")
  return stored
}

const UNIQUE_VIOLATION = "23505"

const loadBoardLabels = (admin: Admin, boardId: string) =>
  ok<{ id: string; text: string }[]>(
    admin.from("labels").select("id, text").eq("board_id", boardId).is("archived_at", null),
    "load labels",
  )

// Which wanted texts reuse a board label (case-insensitively) and which need a
// new row.
function planLabels(boardId: string, wanted: string[], existing: { id: string; text: string }[]) {
  const ids: string[] = []
  const stored: string[] = []
  const fresh: { id: string; board_id: string; text: string; color: LabelColor }[] = []
  for (const t of wanted) {
    const hit = existing.find((l) => l.text.trim().toLowerCase() === t.toLowerCase())
    if (hit) {
      ids.push(hit.id)
      stored.push(hit.text)
    } else {
      const row = { id: crypto.randomUUID(), board_id: boardId, text: t, color: labelColor(t) }
      fresh.push(row)
      ids.push(row.id)
      stored.push(t)
    }
  }
  return { ids, stored, fresh }
}

// The label texts of some cards, keyed by card id (archived labels left out).
export async function loadCardLabels(admin: Admin, cardIds: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>()
  if (!cardIds.length) return out
  const links = await ok<{ card_id: string; label_id: string }[]>(
    admin.from("card_labels").select("card_id, label_id").in("card_id", cardIds),
    "load card labels",
  )
  if (!links.length) return out
  const labels = await ok<{ id: string; text: string }[]>(
    admin.from("labels").select("id, text").in("id", [...new Set(links.map((l) => l.label_id))]).is("archived_at", null),
    "load labels",
  )
  for (const l of links) {
    const text = labels.find((x) => x.id === l.label_id)?.text
    if (text) out.set(l.card_id, [...(out.get(l.card_id) ?? []), text])
  }
  return out
}
