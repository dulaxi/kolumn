import { parseQuickAdd, splitQuickAdd } from '../../../lib/composerParse'

// What was sent this session, newest first. Not persisted on purpose. An
// entry is a plain string, or { shown, tool, values } for a command run from
// the form, so recalling it re-enters command mode.
export const entryText = (e) => (typeof e === 'string' ? e : e.shown)
const RECENT_MAX = 10
export const recent = []
export function remember(entry) {
  const at = recent.findIndex((r) => entryText(r) === entryText(entry))
  if (at !== -1) recent.splice(at, 1)
  recent.unshift(entry)
  recent.length = Math.min(recent.length, RECENT_MAX)
}

// Blue tokens for the whole text. Several cards (lines or a comma list) are
// parsed part by part, so each part's own date lights up.
export function highlightTokens(text) {
  if (splitQuickAdd(text).length < 2) return parseQuickAdd(text, new Date()).tokens
  const sep = text.includes('\n') ? '\n' : ','
  const out = []
  let offset = 0
  for (const seg of text.split(sep)) {
    for (const t of parseQuickAdd(seg, new Date()).tokens) {
      out.push({ ...t, start: t.start + offset, end: t.end + offset })
    }
    offset += seg.length + 1
  }
  return out
}

// Parsed tokens plus mention/command entities, in order; where they overlap
// the entity wins.
export function mergeTokens(parsed, entities) {
  const ents = entities.map((e) => ({ start: e.start, end: e.end, kind: e.kind }))
  const kept = parsed.filter((t) => !ents.some((e) => t.start < e.end && t.end > e.start))
  return [...kept, ...ents].sort((a, b) => a.start - b.start)
}
