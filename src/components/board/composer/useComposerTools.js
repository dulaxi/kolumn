import { useEffect, useMemo, useRef, useState } from 'react'
import { findTools } from '../../../lib/composerTools'
import { insertEntity } from '../../../lib/composerEntities'

// Where a blank starts: a section blank on the board's first section, a
// choice on its default (or first option). A card blank has none — it has to
// be chosen before the command can run.
function initialValues(tool, firstTitle) {
  const values = {}
  for (const b of tool.blanks) {
    if (b.kind === 'column') values[b.key] = firstTitle
    else if (b.kind === 'choice') values[b.key] = b.default ?? b.options[0]
  }
  return values
}

/**
 * The composer's /command state: the slash list while the bar holds just
 * "/word", and command mode (a tool with blanks, filled in a form instead of
 * the textarea). `setBar(text, entities, caret)` writes the bar.
 */
export default function useComposerTools({ text, entities, setBar, overlay, userTools, firstTitle, focusBar }) {
  const [command, setCommand] = useState(null) // { tool, values }
  const [dismissed, setDismissed] = useState(false)
  const [active, setActive] = useState(0)

  const query = !command && overlay === null && /^\/\S*$/.test(text) ? text : null
  const items = useMemo(() => (query === null ? [] : findTools(query, userTools)), [query, userTools])
  const open = query !== null && !dismissed && items.length > 0
  // The bar holds exactly a known command ("/week", maybe trailing spaces),
  // typed rather than picked: a space or Enter picks it, so it becomes the
  // command token instead of losing its blue and adding a card "/week".
  const typed = /^(\/\S+)\s*$/.exec(text)?.[1]?.toLowerCase()
  const exact = !command && typed && !entities.some((e) => e.kind === 'command')
    ? findTools('', userTools).find((t) => t.cmd.toLowerCase() === typed) ?? null
    : null

  // Back in the bar after leaving command mode.
  const was = useRef(false)
  useEffect(() => {
    if (was.current && !command) focusBar()
    was.current = Boolean(command)
  }, [command, focusBar])

  const pick = (tool, fromSlash, values) => {
    // A new pick replaces whatever command the form was showing.
    setCommand(null)
    if (tool.blanks.length) {
      // The slash text was only the query; a menu pick leaves the bar as is.
      if (fromSlash) setBar('', [])
      setCommand({ tool, values: values ?? initialValues(tool, firstTitle) })
      return
    }
    const token = { kind: 'command', id: tool.cmd, label: tool.cmd }
    const old = fromSlash ? null : entities.find((e) => e.kind === 'command')
    const at = old
      ? { start: old.start, end: old.end + (text[old.end] === ' ' ? 1 : 0) }
      : { start: 0, end: fromSlash ? text.length : 0 }
    const next = insertEntity(text, entities, at, token)
    setBar(next.text, next.entities, next.caret)
    focusBar()
  }

  // Handles the bar's keys while the slash list is open (and a space or
  // Enter after an exact typed command); true when it did.
  const slashKeys = (e) => {
    const plainEnter = e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey
    const atEnd = e.target?.selectionStart == null || e.target.selectionStart === text.length
    // Enter with the list open picks its highlighted row (below), which may
    // have been arrowed to; a space, or Enter once the list is gone, takes
    // the exact match.
    if (exact && atEnd && (e.key === ' ' || (plainEnter && !open))) {
      e.preventDefault()
      pick(exact, true)
      return true
    }
    if (!open) return false
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length)
    } else if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey)) {
      pick(items[Math.min(active, items.length - 1)], true)
    } else if (e.key === 'Escape') {
      setDismissed(true)
    } else {
      return false
    }
    e.preventDefault()
    return true
  }

  return {
    command,
    exact,
    setValue: (key, value) => setCommand((c) => c && { ...c, values: { ...c.values, [key]: value } }),
    leave: () => setCommand(null),
    pick,
    slashKeys,
    // The text changed: the list starts over on its first row.
    edited: () => { setDismissed(false); setActive(0) },
    slash: { open, items, active: Math.min(active, Math.max(items.length - 1, 0)), setActive },
  }
}
