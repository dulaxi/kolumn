import { parseQuickAdd, splitQuickAdd } from '../../../lib/composerParse'

// What was sent this session, newest first. Not persisted on purpose. An
// entry is a plain string (a card add), { shown, tool, values } for a command
// run from the form, so recalling it re-enters command mode, or
// { shown, entities, intent: 'ask' } for a free-text ask, so its mentions
// come back and it stays an ask.
export const entryText = (e) => (typeof e === 'string' ? e : e.shown)
const RECENT_MAX = 10
export const recent = []
export function remember(entry) {
  const at = recent.findIndex((r) => entryText(r) === entryText(entry))
  if (at !== -1) recent.splice(at, 1)
  recent.unshift(entry)
  recent.length = Math.min(recent.length, RECENT_MAX)
}

// A free-text ask as Recent keeps it: the trimmed text, its entities shifted
// to match.
export function askEntry(text, entities) {
  const lead = text.length - text.trimStart().length
  return {
    shown: text.trim(),
    entities: entities.map((e) => ({ ...e, start: e.start - lead, end: e.end - lead })),
    intent: 'ask',
  }
}

// A recalled entry's entities that still point at something on this board:
// a mentioned card or section that has gone (or moved boards) is dropped and
// its words stay as plain text.
export function liveEntities(entities = [], { boardId, cards, columns }) {
  return entities.filter((e) => {
    if (e.kind === 'card') return cards[e.id]?.board_id === boardId
    if (e.kind === 'section') return columns[e.id]?.board_id === boardId
    return true
  })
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
