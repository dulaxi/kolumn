import { useCallback, useEffect, useRef, useState } from 'react'
import { runPillLoop } from '../../../lib/pillAgentLoop'
import { diffSnapshot, takeSnapshot, undoPlan } from '../../../lib/boardSnapshot'
import { plainAnswer } from '../../../lib/plainAnswer'
import { namesPhrase } from '../../../lib/composerPreview'
import { useBoardStore } from '../../../store/boardStore'
import { useAuthStore } from '../../../store/authStore'
import { useComposerMarks } from '../../../store/composerMarks'
import { selectCardLabels } from '../../../store/selectors'
import { showToast } from '../../../utils/toast'
import { logError } from '../../../utils/logger'

const NO_PREVIEW = () => []

// The cards a run is watched over: this board's, or every loaded card when
// Kolumn may change any board.
function watched(state, boardId, scope) {
  const all = Object.values(state.cards)
  return scope === 'all' ? all : all.filter((c) => c.board_id === boardId)
}

function labelsOf(state, cards) {
  const map = new Map()
  for (const c of cards) map.set(c.id, selectCardLabels(c.id)(state).map((l) => l.text))
  return map
}

function snapshot(state, boardId, scope) {
  const cards = watched(state, boardId, scope)
  return takeSnapshot(cards, labelsOf(state, cards))
}

const today = () => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

// Cards on the board whose exact title the reply names, as a whole phrase.
function namedCards(text, boardId) {
  return Object.values(useBoardStore.getState().cards)
    .filter((c) => c.board_id === boardId && namesPhrase(text, c.title))
    .map((c) => c.id)
}

/**
 * One AI run from the docked composer: snapshot the board, ring the cards it
 * changes while it works ('working' marks), show the reply as an answer line
 * ('answer' marks on the cards it names) and offer Undo for what changed.
 * `stop()` ends the run on the client: the late reply is ignored, but what
 * already changed can still be undone.
 *
 * Ask first: `arm()` holds the run for a second Enter and shows the preview
 * marks (`previewIds()`, filled by the live preview).
 */
export default function useAgentRun(boardId, { scope = 'board', previewIds = NO_PREVIEW } = {}) {
  const [state, setState] = useState('idle') // 'idle' | 'running' | 'answered'
  const [label, setLabel] = useState('')
  const [cmd, setCmd] = useState(null)
  const [answer, setAnswer] = useState(null)
  const [armed, setArmed] = useState(false)
  const current = useRef(null) // { before, scope, unsub }
  const boardName = useBoardStore((s) => s.boards[boardId]?.name)

  const clearAnswer = useCallback(() => {
    setAnswer(null)
    setState((s) => (s === 'answered' ? 'idle' : s))
    useComposerMarks.getState().clearMarks('answer')
  }, [])

  // Preview marks belong to the live preview (useLivePreview): disarming
  // only lets go of the held run, so typing never blinks the rings.
  const disarm = useCallback(() => setArmed(false), [])

  const arm = () => {
    setArmed(true)
    const ids = previewIds()
    if (ids.length) useComposerMarks.getState().setMarks(ids, 'preview')
  }

  // Ends the watched run: rings off, and Undo for whatever it changed that
  // Undo can put back (label-only changes don't count: labels aren't
  // restored). Returns true when something changed.
  const finish = useCallback(() => {
    const r = current.current
    if (!r) return false
    current.current = null
    r.unsub()
    useComposerMarks.getState().clearMarks('working')
    const state = useBoardStore.getState()
    const cards = watched(state, boardId, r.scope)
    const labels = labelsOf(state, cards)
    const end = takeSnapshot(cards, labels)
    const n = undoPlan(r.before, end, cards).length
    if (!n) return false
    showToast.undoable(`Changed ${n} ${n === 1 ? 'card' : 'cards'}`, () => {
      const { cards, updateCard, deleteCard } = useBoardStore.getState()
      for (const step of undoPlan(r.before, end, Object.values(cards))) {
        if (step.op === 'delete') deleteCard(step.id, { silent: true })
        else updateCard(step.id, step.fields)
      }
    })
    return true
  }, [boardId])

  const stop = useCallback(() => {
    if (!current.current) return
    finish()
    setState('idle')
    setCmd(null)
  }, [finish])

  // Leaving the board (or the composer) ends a run as Stop would, drops every
  // mark and puts the bar back to idle (BoardView keys the composer by board,
  // so this is mostly unmount; a bare boardId change is covered too).
  useEffect(() => () => {
    finish()
    const { clearMarks } = useComposerMarks.getState()
    clearMarks('answer')
    clearMarks('preview')
    setState('idle')
    setLabel('')
    setCmd(null)
    setAnswer(null)
    setArmed(false)
  }, [boardId, finish])

  // Resolves to { ok } — ok when the run worked (no error, no failed step) —
  // or { stopped: true } when Stop ended it first.
  const run = async (text, displayLabel = 'Working', command = null) => {
    if (current.current) return { ok: false }
    disarm()
    clearAnswer()
    const before = snapshot(useBoardStore.getState(), boardId, scope)
    const ringed = new Set()
    const unsub = useBoardStore.subscribe((s) => {
      const cards = watched(s, boardId, scope)
      const { changed, created } = diffSnapshot(before, cards, labelsOf(s, cards))
      const fresh = [...changed, ...created].filter((id) => !ringed.has(id))
      if (!fresh.length) return
      fresh.forEach((id) => ringed.add(id))
      useComposerMarks.getState().setMarks(fresh, 'working')
    })
    const mine = { before, scope, unsub }
    current.current = mine
    setLabel(displayLabel)
    setCmd(command)
    setState('running')

    let result
    try {
      useAuthStore.getState().markOnboardingStep('ai')
      result = await runPillLoop({ text, boardId, boardName, today: today() }, { onProgress: () => {} })
    } catch (err) {
      logError('[BoardComposer]', err)
      result = { error: 'Something went wrong' }
    }
    // Stop (or leaving the board) already ended this run: the reply is late.
    if (current.current !== mine) return { stopped: true }

    const changed = finish()
    setCmd(null)
    const { finalText, rows, error } = result || {}
    const failed = rows?.some((r) => !r.ok)
    const reply = plainAnswer(finalText)
    if (error) {
      showToast.error(/daily limit/i.test(error) ? `${error} Upgrade from Settings → Plan.` : error)
    } else if (failed) {
      // As the pill: a failed step is never silent, even without narration.
      showToast.error(reply || 'Some steps failed')
    } else if (reply) {
      setAnswer(reply)
      setState('answered')
      const named = namedCards(reply, boardId)
      if (named.length) useComposerMarks.getState().setMarks(named, 'answer')
      return { ok: true }
    } else if (!changed) {
      showToast.success('Done')
    }
    setState('idle')
    return { ok: !error && !failed }
  }

  return { state, label, cmd, answer, armed, run, stop, clearAnswer, arm, disarm }
}
