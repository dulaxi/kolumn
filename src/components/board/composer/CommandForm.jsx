import { useEffect, useMemo, useRef, useState } from 'react'
import { CaretDown } from '@phosphor-icons/react'
import { CMD_TOKEN, PLAIN_TOKEN } from '../../../constants/composer'
import { cn } from '../../../utils/cn'
import Menu from '../../ui/Menu'

const EMPTY_LABEL = { column: 'Choose a section', card: 'Choose a card', choice: 'Choose' }

// The words a template puts between two blanks ('" by '), trimmed to the
// plain word ("by"); a longer run is prose the form does not need.
function connector(between) {
  const words = between.replace(/["'.,;:]/g, ' ').trim()
  return words && words.split(/\s+/).length <= 3 ? words : ''
}

// [{ blank, before }] in template order.
function layout(tool) {
  const parts = tool.prompt.split(/\{(\w+)\}/)
  const out = []
  for (let i = 1; i < parts.length; i += 2) {
    const blank = tool.blanks.find((b) => b.key === parts[i])
    if (blank) out.push({ blank, before: out.length ? connector(parts[i - 1]) : '' })
  }
  return out
}

/**
 * Command mode: stands in for the textarea. The /command in blue, then each
 * blank as a button opening its list. Enter runs, Escape (or Backspace with
 * no list open) leaves.
 */
export default function CommandForm({ tool, values, columns, cards, onChange, onLeave, onRun }) {
  const rootRef = useRef(null)
  const rows = useMemo(() => layout(tool), [tool])
  // A blank with nothing chosen yet (a card) opens its list straight away.
  const [openKey, setOpenKey] = useState(() => rows.find((r) => !values[r.blank.key])?.blank.key ?? null)

  useEffect(() => {
    if (!openKey) rootRef.current?.focus()
  }, [openKey])

  const optionsFor = (blank) => (blank.kind === 'column' ? columns : blank.kind === 'card' ? cards : blank.options)

  const onKeyDown = (e) => {
    // Keys inside an open list or on a blank's button are theirs.
    if (e.target !== e.currentTarget || e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      onRun()
    } else if (e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault()
      onLeave()
    }
  }

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={`${tool.label} command`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="flex flex-wrap items-center gap-1.5 pl-1.5 min-h-7 text-prose text-[var(--text-primary)] focus:outline-none"
    >
      <span className={CMD_TOKEN}>{tool.cmd}</span>
      {rows.map(({ blank, before }) => {
        const value = values[blank.key]
        return (
          <span key={blank.key} className="inline-flex items-center gap-1.5">
            {before && <span className="text-[var(--text-secondary)]">{before}</span>}
            <Menu
              open={openKey === blank.key}
              onOpenChange={(o) => setOpenKey(o ? blank.key : null)}
              placement="top-start"
              panelClassName="w-[260px] max-h-[50vh] overflow-auto"
              panel={optionsFor(blank).map((o) => (
                <Menu.Item
                  key={o}
                  selected={value === o}
                  onSelect={() => { onChange(blank.key, o); setOpenKey(null) }}
                >
                  {o}
                </Menu.Item>
              ))}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openKey === blank.key}
                onClick={() => setOpenKey((k) => (k === blank.key ? null : blank.key))}
                className={cn(PLAIN_TOKEN, !value && 'text-[var(--text-secondary)]', 'focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--border-focus)] aria-expanded:bg-[var(--fill-ghost-hover)]')}
              >
                {value || EMPTY_LABEL[blank.kind]}
                <CaretDown size={16} />
              </button>
            </Menu>
          </span>
        )
      })}
    </div>
  )
}
