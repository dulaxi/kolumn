import { useState, useEffect, useRef, useMemo, useCallback, useId } from 'react'
import { CardsThree, X } from '@phosphor-icons/react'
import DynamicIcon from './board/DynamicIcon'
import { useBoardStore } from '../store/boardStore'
import { useNavigate } from 'react-router-dom'
import Modal from './ui/Modal'
import Kbd from './ui/Kbd'
import ListRow from './ui/ListRow'
import Tabs from './ui/Tabs'
import { ICON_BTN } from '../constants/buttonStyles'
import { scopeStep } from '../utils/searchScope'
import { announce } from '../utils/announce'
import Tooltip from './ui/Tooltip'

const SCOPES = [['all', 'All'], ['boards', 'Boards'], ['cards', 'Cards']]


export default function SearchDialog({ open, onClose }) {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('all') // 'all' | 'boards' | 'cards'
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  // Combobox wiring (audit A4): focus stays in the field, the rows are a
  // listbox, and aria-activedescendant names the row ↑ ↓ has reached.
  const listboxId = useId()
  const optionId = (i) => `${listboxId}-opt-${i}`

  const cards = useBoardStore((s) => s.cards)
  const boards = useBoardStore((s) => s.boards)
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const ensureAllCardsLoaded = useBoardStore((s) => s.ensureAllCardsLoaded)

  // Search spans every board — load any the scoped boot skipped when opened.
  useEffect(() => { if (open) ensureAllCardsLoaded() }, [open, ensureAllCardsLoaded])

  // Boards answer from the first keystroke (and list as "recents" with no
  // query); cards need 2+ characters — there are far more of them.
  const boardResults = useMemo(() => {
    if (scope === 'cards') return []
    const q = query.trim().toLowerCase()
    const all = Object.values(boards)
    return (q ? all.filter((b) => (b.name || '').toLowerCase().includes(q)) : all).slice(0, q ? 6 : 5)
  }, [query, boards, scope])

  const cardResults = useMemo(() => {
    if (scope === 'boards') return []
    const q = query.trim().toLowerCase()
    if (!q || q.length < 2) return []
    return Object.values(cards)
      .filter((c) => {
        if (c.archived) return false
        const title = (c.title || '').toLowerCase()
        const desc = (c.description || '').toLowerCase()
        const taskNum = `#${c.task_number}`
        return title.includes(q) || desc.includes(q) || taskNum.includes(q)
      })
      .slice(0, 12)
  }, [query, cards, scope])

  // One flat list drives the keyboard selection across both groups.
  const results = useMemo(() => [
    ...boardResults.map((b) => ({ kind: 'board', item: b })),
    ...cardResults.map((c) => ({ kind: 'card', item: c })),
  ], [boardResults, cardResults])

  // Splits a string into segments around case-insensitive matches of `q`,
  // bolding each match (claude.ai does the same).
  const renderHighlighted = (text, q) => {
    const trimmed = (q || '').trim()
    if (!trimmed || trimmed.length < 2 || !text) return text
    const lower = text.toLowerCase()
    const needle = trimmed.toLowerCase()
    const parts = []
    let i = 0
    while (i < text.length) {
      const found = lower.indexOf(needle, i)
      if (found === -1) {
        parts.push(text.slice(i))
        break
      }
      if (found > i) parts.push(text.slice(i, found))
      parts.push(
        <span
          key={found}
          className="font-bold"
        >
          {text.slice(found, found + needle.length)}
        </span>,
      )
      i = found + needle.length
    }
    return parts
  }

  useEffect(() => {
    if (open) {
      setQuery('')
      setScope('all')
      setSelectedIdx(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    setSelectedIdx(0)
  }, [query, scope])

  // ↑ ↓ can reach rows below the list's fold: bring the picked one into
  // view (audit DS10). `nearest` leaves a row that's already visible alone.
  useEffect(() => {
    if (!open) return
    document.getElementById(optionId(selectedIdx))?.scrollIntoView?.({ block: 'nearest' })
  }, [open, selectedIdx]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelect = useCallback((card) => {
    if (card.board_id) setActiveBoard(card.board_id)
    navigate('/boards')
    onClose()
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('kolumn:open-card', { detail: { cardId: card.id } }))
    }, 100)
  }, [setActiveBoard, navigate, onClose])

  const handleSelectBoard = useCallback((board) => {
    setActiveBoard(board.id)
    navigate('/boards')
    onClose()
  }, [setActiveBoard, navigate, onClose])

  // The same line the empty state shows, or the result count — read out by
  // the app's live region once typing settles (audit A4/A19).
  const emptyMessage = query.trim().length >= 2 || scope === 'boards' ? 'No results found' : 'Type to search cards'
  const resultMessage = results.length > 0
    ? `${results.length} result${results.length === 1 ? '' : 's'}`
    : emptyMessage
  useEffect(() => {
    if (!open) return undefined
    const t = setTimeout(() => announce(resultMessage), 300)
    return () => clearTimeout(t)
  }, [open, resultMessage])

  const choose = (entry) => (entry.kind === 'board' ? handleSelectBoard(entry.item) : handleSelect(entry.item))

  const handleKeyDown = (e) => {
    const step = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? scopeStep(e.key, e.currentTarget) : 0
    if (step) {
      e.preventDefault()
      setScope((cur) => {
        const i = SCOPES.findIndex(([v]) => v === cur)
        return SCOPES[Math.min(Math.max(i + step, 0), SCOPES.length - 1)][0]
      })
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault()
      choose(results[selectedIdx])
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="flex items-start justify-center pt-[clamp(32px,calc(50vh_-_288px),25vh)]"
      initialFocusRef={inputRef}
    >
      {/* claude.ai search dialog (measured 2026-12-07, placement
          remeasured 2026-12-09): 672px, r20. Claude centres its 575px-tall
          panel but never lower than 25vh, with a 32px floor on short
          windows: 113px down at 800 tall, 350 at 1400. A bare 14px field with a ✕ on the right (no magnifier),
          14px scope tabs over a divider, 12px group labels, 36px rows, and
          a 42px footer of label + key-chip hints. 24px left gutter
          throughout; rows inset 10px. */}
      <div
        className="relative w-full max-w-2xl mx-4 bg-[var(--surface-card)] rounded-sheet shadow-[var(--overlay-ring),var(--shadow-raised)] overflow-hidden"
      >
        <div className="flex items-center gap-3 pl-6 pr-3 pt-3 pb-2">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search"
            aria-label="Search boards and cards"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls={listboxId}
            aria-activedescendant={results[selectedIdx] ? optionId(selectedIdx) : undefined}
            className="flex-1 h-7 bg-transparent border-none text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none ring-0 shadow-none text-body"
          />
          <Tooltip content="Close" placement="bottom">
            <button type="button" onClick={onClose} aria-label="Close search" className={ICON_BTN}>
              <X />
            </button>
          </Tooltip>
        </div>

        {/* The Tabs primitive (claude.ai's underline tabs), over the divider. */}
        <div className="px-6 border-b border-[var(--border-default)]">
          <Tabs
            ariaLabel="Search scope"
            value={scope}
            onValueChange={(v) => { setScope(v); inputRef.current?.focus() }}
            items={SCOPES.map(([value, label]) => ({ value, label }))}
          />
        </div>

        <div className="px-2.5 pt-1 pb-2 overflow-y-auto" style={{ maxHeight: 'min(440px, 50vh)' }}>
          {results.length > 0 ? (
            <div role="listbox" id={listboxId} aria-label="Search results">
              {boardResults.length > 0 && (
                <ResultGroup label={query.trim() ? 'Boards' : 'Recent boards'}>
                  {boardResults.map((board, i) => (
                    <ResultRow key={board.id} id={optionId(i)} selected={i === selectedIdx} onClick={() => handleSelectBoard(board)}
                      icon={<DynamicIcon name={board.icon || 'cards-three'} className="w-4 h-4" />}>
                      {renderHighlighted(board.name, query)}
                    </ResultRow>
                  ))}
                </ResultGroup>
              )}
              {cardResults.length > 0 && (
                <ResultGroup label="Cards">
                  {cardResults.map((card, i) => (
                    <ResultRow key={card.id} id={optionId(boardResults.length + i)} selected={boardResults.length + i === selectedIdx} onClick={() => handleSelect(card)}
                      icon={<CardsThree size={16} />} meta={boards[card.board_id]?.name}>
                      {renderHighlighted(card.title, query)}
                    </ResultRow>
                  ))}
                </ResultGroup>
              )}
            </div>
          ) : (
            // A quiet grey line, not the EmptyState block (owner, 2026-12-13, audit DS11).
            <div className="text-center py-8 text-body text-[var(--text-muted)]">
              {emptyMessage}
            </div>
          )}
        </div>

        <div className="flex items-center gap-5 pl-6 pr-4 h-[42px] border-t border-[var(--border-default)] text-caption text-[var(--text-muted)]">
          <Hint label="Close"><Kbd>Esc</Kbd></Hint>
          <Hint label="Change type"><Kbd>←</Kbd><Kbd>→</Kbd></Hint>
          <Hint label="Navigate"><Kbd>↑</Kbd><Kbd>↓</Kbd></Hint>
          <Hint label="Open"><Kbd>↵</Kbd></Hint>
        </div>
      </div>
    </Modal>
  )
}

function Hint({ label, children }) {
  return <span className="flex items-center gap-1.5">{label}<span className="flex gap-0.5">{children}</span></span>
}

function ResultGroup({ label, children }) {
  return (
    <div role="group" aria-label={label}>
      <div aria-hidden="true" className="px-3.5 pt-3 pb-2 text-caption text-[var(--text-muted)]">{label}</div>
      {children}
    </div>
  )
}

// An option of the listbox: focus never leaves the search field (the
// field's aria-activedescendant points here), so the row is out of the tab
// order. Still a <button> so a click works as before.
function ResultRow({ id, selected, onClick, icon, meta, children }) {
  // ListRow (DESIGN.md Reference → List row): 32px, 16px icon, mauve-cream
  // selected; the board name and, on the selected row, the ↵ chip trail it.
  return (
    <ListRow
      id={id}
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      onClick={onClick}
      selected={selected}
      icon={icon}
      title={children}
      trailing={(meta || selected) ? (
        <span className="flex items-center gap-2">
          {meta && <span className="text-body text-[var(--text-muted)]">{meta}</span>}
          {selected && <span aria-hidden="true" className="contents"><Kbd>↵</Kbd></span>}
        </span>
      ) : null}
    />
  )
}
