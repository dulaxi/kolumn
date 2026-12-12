import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ArrowElbowDownLeft, ClockCounterClockwise, NotePencil, Plus } from '@phosphor-icons/react'
import { COMPOSER_BAR, COMPOSER_TEXT } from '../../../constants/composer'
import { parseQuickAdd, splitQuickAdd, guessIntent } from '../../../lib/composerParse'
import { runPillLoop } from '../../../lib/pillAgentLoop'
import { useBoardStore } from '../../../store/boardStore'
import { useAuthStore } from '../../../store/authStore'
import { useSelectedCardIds } from '../../../store/cardSelection'
import { selectBoardLabels } from '../../../store/selectors'
import { isMacPlatform, useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts'
import { showToast } from '../../../utils/toast'
import { logError } from '../../../utils/logger'
import { cn } from '../../../utils/cn'
import Button from '../../ui/Button'
import Kbd from '../../ui/Kbd'
import Textarea from '../../ui/Textarea'
import Menu from '../../ui/Menu'
import LetterWave from '../../ui/LetterWave'
import ComposerHighlight from './ComposerHighlight'

// The textarea and its highlight mirror wear exactly these classes, so the
// blue tokens sit under the right glyphs.
const FIELD = cn(COMPOSER_TEXT, 'block max-h-40 overflow-y-auto whitespace-pre-wrap break-words')

// What was sent this session, newest first. Not persisted on purpose.
const RECENT_MAX = 10
const recent = []
function remember(text) {
  const at = recent.indexOf(text)
  if (at !== -1) recent.splice(at, 1)
  recent.unshift(text)
  recent.length = Math.min(recent.length, RECENT_MAX)
}

const NO_TOKENS = []

// Blue tokens for the whole text. Several cards (lines or a comma list) are
// parsed part by part, so each part's own date lights up.
function highlightTokens(text) {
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

const flip = (intent) => (intent === 'ask' ? 'card' : 'ask')

/**
 * The docked board composer: one line at the bottom of a board that adds
 * cards (dates and #labels understood, in blue) or asks Kolumn through the
 * pill's agent loop. Results come back as toasts.
 */
export default function BoardComposer({ boardId, onOpenInstructions, selectionSlot = null }) {
  const [text, setText] = useState('')
  const [override, setOverride] = useState(null)
  const [running, setRunning] = useState(false)
  const [focused, setFocused] = useState(false)
  const [recentOpen, setRecentOpen] = useState(false)
  const [plusOpen, setPlusOpen] = useState(false)
  const runningRef = useRef(false)
  const inputRef = useRef(null)
  const mirrorRef = useRef(null)
  const recentRef = useRef(null)

  const boardName = useBoardStore((s) => s.boards[boardId]?.name)
  const columns = useBoardStore((s) => s.columns)
  const boardLabels = useBoardStore(selectBoardLabels(boardId))
  const selectedIds = useSelectedCardIds(boardId)

  const firstColumn = useMemo(() => {
    let first = null
    for (const id in columns) {
      const c = columns[id]
      if (c.board_id === boardId && (!first || c.position < first.position)) first = c
    }
    return first
  }, [columns, boardId])

  const empty = !text.trim()
  const intent = override ?? guessIntent(text)

  const labelText = (label) => boardLabels.find((l) => l.text.toLowerCase() === label)?.text ?? label

  const parts = useMemo(() => (empty ? [] : splitQuickAdd(text)), [text, empty])
  const single = parts.length === 1 ? parseQuickAdd(parts[0], new Date()) : null

  const tokens = useMemo(
    () => (!empty && intent === 'card' ? highlightTokens(text) : NO_TOKENS),
    [text, empty, intent],
  )
  const highlighting = tokens.length > 0 && !running

  let hint = null
  if (!empty && !running) {
    if (intent === 'ask') hint = 'Ask Kolumn'
    else if (firstColumn && parts.length > 1) hint = `${parts.length} new cards in ${firstColumn.title}`
    else if (firstColumn && single) {
      hint = `New card in ${firstColumn.title}`
      if (single.dueDate) hint += ` · ${format(parseISO(single.dueDate), 'EEE, MMM d')}`
      for (const l of single.labels) hint += ` · ${labelText(l)}`
    }
  }

  const syncScroll = () => {
    if (mirrorRef.current && inputRef.current) mirrorRef.current.scrollTop = inputRef.current.scrollTop
  }
  // Also after each render: the mirror mounts, and the text grows, mid-scroll.
  useLayoutEffect(syncScroll)

  const shortcuts = useMemo(() => [{
    key: 'j',
    mod: true,
    allowInInput: true,
    // An open dialog keeps the keyboard; ⌘J never pulls focus out of it.
    when: () => !document.querySelector('[aria-modal="true"]'),
    handler: (e) => { e.preventDefault(); inputRef.current?.focus() },
  }], [])
  useKeyboardShortcuts(shortcuts)

  // A keyboard-opened recent list starts on its first row.
  useEffect(() => {
    if (recentOpen) recentRef.current?.querySelector('[data-menu-item]')?.focus()
  }, [recentOpen])

  const addCards = async (value) => {
    if (!firstColumn) {
      showToast.error('Add a section first')
      return
    }
    const list = splitQuickAdd(value)
    const addCard = useBoardStore.getState().addCard
    // addCard returns null without throwing (rate limit, missing board) and
    // says why itself; parts it refused stay in the bar to try again.
    const failed = []
    for (const part of list) {
      const { title, dueDate, labels } = parseQuickAdd(part, new Date())
      const id = await addCard(boardId, firstColumn.id, { title, dueDate, labelSpecs: labels.map(labelText) })
      if (!id) failed.push(part)
    }
    const added = list.length - failed.length
    if (added) {
      showToast.success(added === 1 ? `Added to ${firstColumn.title}` : `Added ${added} cards to ${firstColumn.title}`)
    }
    remember(value)
    setText(failed.join('\n'))
    setOverride(null)
  }

  // The old quick-add pill's call, unchanged; its answer comes back as a
  // toast instead of a notice above the pill.
  const ask = async (value) => {
    runningRef.current = true
    setRunning(true)
    remember(value)
    setText('')
    setOverride(null)
    const { cards } = useBoardStore.getState()
    const titles = selectedIds.map((id) => `"${cards[id]?.title ?? ''}"`)
    const sent = titles.length ? `About these cards: ${titles.join(', ')}. ${value}` : value
    try {
      const today = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date())
      useAuthStore.getState().markOnboardingStep('ai')
      const { finalText, rows, error } = await runPillLoop(
        { text: sent, boardId, boardName, today },
        { onProgress: () => {} },
      )
      if (error) {
        showToast.error(/daily limit/i.test(error) ? `${error} Upgrade from Settings → Plan.` : error)
      } else if (rows?.some((r) => !r.ok)) {
        // As the pill: a failed step is never silent, even without narration.
        showToast.error(finalText?.trim() || 'Some steps failed')
      } else if (finalText?.trim()) {
        showToast.info(finalText.trim())
      } else {
        showToast.success('Done')
      }
    } catch (err) {
      logError('[BoardComposer]', err)
      showToast.error('Something went wrong')
    }
    runningRef.current = false
    setRunning(false)
    inputRef.current?.focus()
  }

  const submit = (flipped = false) => {
    const value = text.trim()
    if (!value || runningRef.current) return
    const chosen = flipped ? flip(intent) : intent
    if (flipped) setOverride(chosen)
    if (chosen === 'ask') ask(value)
    else addCards(value)
  }

  const onKeyDown = (e) => {
    // Enter that confirms an IME composition (Japanese, Chinese…) is the
    // input method's, not a send.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit(e.metaKey || e.ctrlKey)
    } else if (e.key === 'ArrowUp' && !text && recent.length && !running) {
      e.preventDefault()
      setRecentOpen(true)
    }
  }

  const onChange = (e) => {
    setText(e.target.value)
    setOverride(null)
  }

  const pick = (value) => {
    setRecentOpen(false)
    setText(value)
    setOverride(null)
    inputRef.current?.focus()
  }

  const placeholder = running
    ? ''
    : selectedIds.length
      ? `Ask about these ${selectedIds.length} cards`
      : 'Add a card, or ask Kolumn'
  const showKeyHint = !text && !focused && !running

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* One 46px line: 8px padding + 1 + the 28px button + 1 + 8. */}
      <div className={cn(COMPOSER_BAR, 'relative p-2')}>
        {/* The recent list hangs off the bar's top-left corner. */}
        <div ref={recentRef} className="absolute left-0 top-0">
          <Menu
            open={recentOpen}
            onOpenChange={(o) => { if (!o) { setRecentOpen(false); inputRef.current?.focus() } }}
            placement="top-start"
            panelClassName="w-[380px]"
            panel={recent.map((r) => (
              <Menu.Item key={r} icon={<ClockCounterClockwise />} onSelect={() => pick(r)}>
                {r}
              </Menu.Item>
            ))}
          >
            <span className="block w-px h-px" />
          </Menu>
        </div>

        <div className="flex items-end gap-2 py-px">
          <div className="relative flex-1 min-w-0">
            {highlighting && <ComposerHighlight ref={mirrorRef} text={text} tokens={tokens} className={FIELD} />}
            {running && (
              <div aria-hidden="true" className={cn(FIELD, 'absolute inset-0 pointer-events-none text-[var(--text-muted)]')}>
                <LetterWave text="Working" />
              </div>
            )}
            {/* Bare Textarea grows with the text; FIELD caps it at max-h-40. */}
            <Textarea
              ref={inputRef}
              variant="bare"
              autoGrow
              rows={1}
              value={text}
              readOnly={running}
              aria-busy={running || undefined}
              aria-label="Board composer"
              placeholder={placeholder}
              onChange={onChange}
              onKeyDown={onKeyDown}
              onScroll={syncScroll}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className={cn(FIELD, 'relative', highlighting && 'text-transparent caret-[var(--text-primary)]')}
            />
          </div>

          {showKeyHint && (
            <span aria-hidden="true" className="flex items-center gap-1 h-control shrink-0">
              <Kbd>{isMacPlatform() ? '⌘' : 'Ctrl'}</Kbd>
              <Kbd>J</Kbd>
            </span>
          )}
          {!empty && intent === 'card' && !running ? (
            <Button size="icon-sm" aria-label="Add card" onClick={() => submit()} className="shrink-0">
              <Plus size={20} />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Send"
              disabled={empty || running}
              onClick={() => submit()}
              className="shrink-0"
            >
              <ArrowElbowDownLeft size={20} />
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 mt-1.5 min-w-0">
        <Menu
          open={plusOpen}
          onOpenChange={setPlusOpen}
          placement="top-start"
          panel={
            <Menu.Item
              icon={<NotePencil />}
              description="How Kolumn should work on this board"
              onSelect={() => { setPlusOpen(false); onOpenInstructions?.() }}
            >
              Board instructions
            </Menu.Item>
          }
        >
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Add to the board"
            aria-haspopup="menu"
            aria-expanded={plusOpen}
            onClick={() => setPlusOpen((o) => !o)}
          >
            <Plus size={20} />
          </Button>
        </Menu>
        {selectionSlot}
        {hint && (
          <span className="min-w-0 truncate text-body text-[var(--text-secondary)]">{hint}</span>
        )}
      </div>
    </div>
  )
}
