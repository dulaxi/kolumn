import { useEffect, useMemo, useRef } from 'react'
import { makePreviewMatcher } from '../../../lib/composerPreview'
import { useComposerMarks } from '../../../store/composerMarks'

export const PREVIEW_DEBOUNCE_MS = 150
const NONE = []

/**
 * The live preview: while `enabled` (a free-text ask, nothing running), the
 * cards the typed request would touch get a 'preview' mark (150 ms after the
 * last keystroke). `count` is how many cards carry the mark; `current()` matches
 * the latest text right now while live (Ask first's Run uses it). Marks clear on empty text, when
 * disabled, on a board change and on unmount.
 */
export default function useLivePreview(boardId, text, enabled, { boardCards, boardColumns, labelsByCard }) {
  const matcher = useMemo(() => makePreviewMatcher(), [])
  const latest = useRef({})
  latest.current = { boardCards, boardColumns, labelsByCard }

  const match = (value) => {
    const l = latest.current
    return matcher(value, l.boardCards, { columns: l.boardColumns, labelsByCard: l.labelsByCard })
  }

  const live = enabled && Boolean(text.trim())
  useEffect(() => {
    if (!live) return undefined
    const timer = setTimeout(() => {
      const ids = match(text)
      const marks = useComposerMarks.getState()
      marks.clearMarks('preview')
      if (ids.length) marks.setMarks(ids, 'preview')
    }, PREVIEW_DEBOUNCE_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, text, boardCards, boardColumns, labelsByCard])

  // Not live (empty, running, a command…): nothing is previewed.
  useEffect(() => {
    if (!live) useComposerMarks.getState().clearMarks('preview')
  }, [live])
  useEffect(() => () => useComposerMarks.getState().clearMarks('preview'), [boardId])

  // The badge counts the marks themselves, so it can never disagree with them.
  const count = useComposerMarks((s) => Object.values(s.marks).filter((m) => m === 'preview').length)

  return { count, current: () => (live ? match(text) : NONE) }
}
