// Mention / command ranges over the composer's text. Pure: every function
// returns new arrays and never points an entity at text it no longer covers.

// Entities before the replaced span [from, to) stay, ones from `to` on shift
// by `delta`, ones overlapping it are dropped.
function remap(entities, from, to, delta) {
  const out = []
  for (const e of entities) {
    if (e.end <= from) out.push(e)
    else if (e.start >= to) out.push({ ...e, start: e.start + delta, end: e.end + delta })
  }
  return out
}

export function applyEdit(prevText, nextText, entities) {
  const min = Math.min(prevText.length, nextText.length)
  let p = 0
  while (p < min && prevText[p] === nextText[p]) p += 1
  let s = 0
  while (s < min - p && prevText[prevText.length - 1 - s] === nextText[nextText.length - 1 - s]) s += 1
  return remap(entities, p, prevText.length - s, nextText.length - prevText.length)
}

export function insertEntity(text, entities, at, entity) {
  const insert = `${entity.label} `
  const kept = remap(entities, at.start, at.end, insert.length - (at.end - at.start))
  const token = { start: at.start, end: at.start + entity.label.length, kind: entity.kind, id: entity.id ?? null, label: entity.label }
  return {
    text: text.slice(0, at.start) + insert + text.slice(at.end),
    entities: [...kept, token].sort((a, b) => a.start - b.start),
    caret: at.start + insert.length,
  }
}

// Backspace with the caret at a token's end (or just past the one space that
// follows it) removes the whole token; anything else is the textarea's job.
export function deleteBackward(text, entities, caret) {
  const hit = entities.find((e) => e.end === caret || (e.end + 1 === caret && text[e.end] === ' '))
  if (!hit) return null
  const to = text[hit.end] === ' ' ? hit.end + 1 : hit.end
  return {
    text: text.slice(0, hit.start) + text.slice(to),
    entities: remap(entities, hit.start, to, hit.start - to),
    caret: hit.start,
  }
}
