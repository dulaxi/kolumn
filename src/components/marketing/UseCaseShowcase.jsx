import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { Pause, Play } from '@phosphor-icons/react'

import CardVisual from '../board/CardVisual'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import useReducedMotion from '../../hooks/useReducedMotion'
import useOnScreen from '../../hooks/useOnScreen'
import { USE_CASES } from '../../content/use-cases'

// The landing page's "is this for me?" section: six examples read as one
// sentence, and the board underneath fills in with whichever one you point
// at.
//
// Design notes, because each of these is load-bearing:
//
// - **The examples are a tablist** (owner pick 2026-12-12, marketing pass).
//   Click, tap or ← → / Home / End select one and stop the cycle; hovering
//   one previews it. Each still leads to a real template page: the selected
//   example's "… template →" link under the board.
//
// - **It cycles on its own, and pauses whenever you are near it.** A
//   hover-only affordance is invisible — nobody hovers a paragraph — so the
//   board advances every AUTO_MS to teach the connection. It holds while the
//   pointer is over the section or focus is inside it, while it is
//   off-screen, and under reduced motion; a ghost pause / play button stops
//   or restarts it for good (WCAG 2.2.2, Pause, Stop, Hide — touch included,
//   which hover and focus never covered).
//
// - **The board's height is pinned.** Use cases have different card counts,
//   so without a floor the whole page below would jump every few seconds.
//
// - **The swap is Material's "fade through", not an entrance animation.**
//   See the long note beside the keyframes in index.css: the outgoing board
//   leaves *before* the incoming one arrives. Two earlier attempts here
//   animated only an entrance, which pops no matter which entrance you pick,
//   because the outgoing content was still vanishing on a single frame.
//
// - **No aria-live.** This is auto-advancing content, and a live region
//   would interrupt a screen-reader user every AUTO_MS with a board they
//   never asked for. Carousel guidance is explicit that auto-rotating
//   content should not announce itself. The tabs are the accessible
//   interaction point, and focusing one pauses the rotation.
//
// - **Reduced motion skips the state machine entirely** — no fade, no scale,
//   and the cycle starts paused (the play button can still start it).
//   Selecting still switches, instantly.

// How long each example holds before the board advances. Tuned for reading,
// not for pace: a three-column board with four cards takes longer than a
// glance to take in, and a strip that flicks past faster than you can read it
// reads as a distraction rather than an invitation. 6.5s also sits inside the
// 5–7s dwell that carousel guidance recommends. Exported so the tests pin the
// real value instead of a copy that can drift out of sync.
export const AUTO_MS = 6500

// Must equal --dur-fade-through-out in index.css: the content swaps at the
// moment the outgoing panel finishes leaving, so this timer and that duration
// are one number living in two places. Same constraint, and same reason, as
// OVERLAY_EXIT_MS / MODAL_EXIT_MS in src/constants/motion.js — a CSS custom
// property isn't readable synchronously without a getComputedStyle round-trip.
export const FADE_OUT_MS = 90

// Tallest column across all six use cases, in cards. Drives the min-height so
// switching between a 2-card column and a 1-card column doesn't reflow the
// page. Derived rather than typed so adding a card to use-cases.js can't
// silently reintroduce the jump.
// Pinning the board's height is what stops the page below it lurching every
// time the board advances. The floor is DERIVED from the content rather than
// typed, so adding a card or a description to use-cases.js can't silently
// reintroduce the jump — which it did once already, when descriptions were
// added and a hardcoded floor stopped covering the tallest column.
//
// The three constants are measured, not guessed: a card is 88px plus the 8px
// gap beneath it, a two-line-clamped description adds 31px, and a column
// header is 32px. Erring a few pixels high costs invisible whitespace; erring
// low costs a visible twitch, so round up when in doubt.
const CARD_PX = 96
const CARD_DESCRIPTION_PX = 31
const COLUMN_HEADER_PX = 32
const COLUMN_GAP_PX = 20
const ROW_GAP_PX = 24

const columnHeight = (cards) =>
  cards.length * CARD_PX + cards.filter((c) => c.description).length * CARD_DESCRIPTION_PX

// Desktop: three columns side by side, so the tallest single column wins.
const BOARD_MIN_HEIGHT = COLUMN_HEADER_PX + Math.max(
  ...USE_CASES.flatMap((u) => u.columns.map((col) => columnHeight(col.cards))),
)

// Tablet: two columns per row, so each row is as tall as its taller column,
// and the rows stack with a 24px gap.
const BOARD_MIN_HEIGHT_TWO_UP = Math.max(
  ...USE_CASES.map((u) => {
    let total = 0
    for (let i = 0; i < u.columns.length; i += 2) {
      const row = u.columns.slice(i, i + 2)
      total += COLUMN_HEADER_PX + Math.max(...row.map((col) => columnHeight(col.cards)))
    }
    return total + ROW_GAP_PX * (Math.ceil(u.columns.length / 2) - 1)
  }),
)

// Mobile: the columns stack, so a use case's whole board is the measurement,
// headers and inter-column gaps included.
const BOARD_MIN_HEIGHT_STACKED = Math.max(
  ...USE_CASES.map((u) =>
    u.columns.reduce((n, col) => n + columnHeight(col.cards) + COLUMN_HEADER_PX, 0)
    + COLUMN_GAP_PX * (u.columns.length - 1),
  ),
)

// 290px is the app's true card width — the same figure the Open Graph cards
// use. Letting the columns flex to fill 1152px would render the product's card
// at roughly twice its real size, which is exactly the fidelity the shared
// CardVisual exists to preserve. The grid tracks in UseCaseShowcase carry the
// 290px (Tailwind literals, because the JIT only sees literals).
function BoardColumn({ title, cards }) {
  return (
    <div className="min-w-0">
      {/* Not a heading. This section has no h2 of its own, so an <h3> here
          would skip a level from the page's h1 — and a fake board's column
          names are part of an illustration, not the document outline. */}
      <p className="mb-3 font-sans text-body font-semibold text-[var(--text-primary)]">{title}</p>
      {/* labelStyle="alt" is the outlined colour pill. The default style
          renders a label as faint lowercase "/catering" text, which reads as a
          path fragment rather than a tag, and loses the colour that makes each
          example feel like a different world. */}
      <div className="flex flex-col gap-2">
        {cards.map((c) => (
          <CardVisual key={c.id} card={c} labels={c.labels} labelStyle="alt" interactive={false} dueDateLabel={c.dueLabel} />
        ))}
      </div>
    </div>
  )
}

// claude.ai's tab focus: the blue flush ring, never the selected look.
const TAB_FOCUS =
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]'

export default function UseCaseShowcase() {
  const [active, setActive] = useState(0)
  // 'in' while the board is arriving or settled, 'out' while the previous one
  // is leaving. Flipping the className between the two is what restarts each
  // animation, so no key churn is needed to replay them.
  const [phase, setPhase] = useState('in')
  // The person's own choice, once they make one: false after they select an
  // example or press pause, true after they press play. Until then the cycle
  // plays — unless reduced motion asks for stillness.
  const [playChoice, setPlayChoice] = useState(null)
  const [hovering, setHovering] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const reducedMotion = useReducedMotion()
  const sectionRef = useRef(null)
  const tabRefs = useRef([])
  const onScreen = useOnScreen(sectionRef)
  const playing = playChoice ?? !reducedMotion
  const running = playing && !hovering && !focusWithin && onScreen
  // A ref, not state, so a hover landing mid-fade retargets the transition
  // already in flight instead of queueing a second one behind it.
  const pendingRef = useRef(null)

  const goTo = useCallback((i) => {
    if (i === (pendingRef.current ?? active)) return
    if (reducedMotion) { setActive(i); return }
    pendingRef.current = i
    setPhase('out')
  }, [active, reducedMotion])

  // Click, tap or arrow key: show it and stop the cycle for good.
  const select = useCallback((i) => {
    setPlayChoice(false)
    goTo(i)
  }, [goTo])

  // Swap the content at the moment the outgoing panel has finished leaving.
  // This is the half that both earlier attempts were missing.
  useEffect(() => {
    if (phase !== 'out') return undefined
    const t = setTimeout(() => {
      if (pendingRef.current !== null) setActive(pendingRef.current)
      pendingRef.current = null
      setPhase('in')
    }, FADE_OUT_MS)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => {
      // Advance from whatever is already queued, so a tick that lands during
      // a fade doesn't skip an example.
      const from = pendingRef.current ?? active
      goTo((from + 1) % USE_CASES.length)
    }, AUTO_MS)
    return () => clearInterval(id)
  }, [running, goTo, active])

  const onTabKeyDown = (e) => {
    const last = USE_CASES.length - 1
    const from = pendingRef.current ?? active
    let to = null
    if (e.key === 'ArrowRight') to = from === last ? 0 : from + 1
    else if (e.key === 'ArrowLeft') to = from === 0 ? last : from - 1
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = last
    if (to === null) return
    e.preventDefault()
    select(to)
    tabRefs.current[to]?.focus()
  }

  const useCase = USE_CASES[active]
  // The tab that is (or is about to be) selected, so the highlight moves on
  // the click rather than after the outgoing board has faded.
  const selected = pendingRef.current ?? active

  return (
    <section ref={sectionRef} className="page-container pb-(--section-gap)">
      {/* Pointer or focus on the examples or the board pauses the cycle.
          The control row below sits outside this, so pressing play resumes
          straight away rather than waiting for the pointer to leave. */}
      <div
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setFocusWithin(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocusWithin(false) }}
      >
      <div className="max-w-3xl mx-auto text-center">
        <div
          role="tablist"
          aria-label="Examples"
          onKeyDown={onTabKeyDown}
          className="font-heading font-[425] text-page-title sm:text-hero text-[var(--text-primary)] tracking-tight leading-snug text-balance"
        >
          {USE_CASES.map((item, i) => {
            const isSelected = i === selected
            return (
              <span key={item.to} role="presentation">
                <button
                  ref={(el) => { tabRefs.current[i] = el }}
                  type="button"
                  role="tab"
                  id={`usecase-tab-${i}`}
                  aria-selected={isSelected}
                  aria-controls="usecase-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => select(i)}
                  onMouseEnter={() => goTo(i)}
                  /* nowrap: a phrase never breaks across lines ("Client /
                     work."); breaks land between examples. Selected is the
                     app's selected fill, mauve-cream, with primary text;
                     the others are secondary, underlined, primary on hover.
                     The full stop is inside the tab (so the fill covers
                     it) but hidden from its name. */
                  className={`whitespace-nowrap rounded-lg px-1 cursor-pointer transition-colors duration-(--dur-hover) ease-hover ${TAB_FOCUS} ${
                    isSelected
                      ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className={isSelected ? '' : 'underline decoration-1 underline-offset-4 decoration-[var(--border-default)]'}>
                    {item.label}
                  </span>
                  <span aria-hidden="true">.</span>
                </button>
                {i < USE_CASES.length - 1 ? ' ' : ''}
              </span>
            )
          })}
        </div>
        <p className="mt-4 text-mk-copy text-[var(--text-secondary)]">
          If it is a list of things that need doing, it goes on a board.
        </p>
      </div>

      <div
        data-usecase-board
        id="usecase-panel"
        role="tabpanel"
        aria-labelledby={`usecase-tab-${active}`}
        /* --surface-page, not --surface-raised: raised is a heavy grey
           against the page, and this panel is mostly empty space around a
           few cards. Sitting on the page colour with a hairline border keeps
           the board quiet, and the cards keep their separation via their
           own border + shadow-sm. It theme-flips correctly too: in dark the
           panel is the darkest layer, so the cards still lift off it. */
        className="mt-10 max-w-6xl mx-auto rounded-3xl border border-[var(--border-default)] bg-[var(--surface-page)] p-6 sm:p-8"
      >
        {/* Three layouts, by the width the 290px columns need: stacked under
            760, two columns per row from 760, all three in a row from 1096
            (3 × 290 + 2 gaps + 64 panel padding = 982, plus the fluid
            --page-margin on both sides, fits from ~1090). Each layout has
            its own height floor; a plain inline min-height can't carry a
            media query, so they go in as custom properties and the rule in
            index.css picks the right one. */}
        <div
          data-phase={phase}
          className={`usecase-board-row grid grid-cols-1 gap-5 min-[760px]:grid-cols-[repeat(2,290px)] min-[760px]:justify-center min-[760px]:gap-6 min-[1096px]:grid-cols-[repeat(3,290px)] ${
            phase === 'out' ? 'animate-fade-through-out' : 'animate-fade-through-in'
          }`}
          style={{
            '--board-min': `${BOARD_MIN_HEIGHT}px`,
            '--board-min-two-up': `${BOARD_MIN_HEIGHT_TWO_UP}px`,
            '--board-min-stacked': `${BOARD_MIN_HEIGHT_STACKED}px`,
          }}
        >
          {useCase.columns.map((col) => (
            <BoardColumn key={`${useCase.label}-${col.title}`} title={col.title} cards={col.cards} />
          ))}
        </div>
      </div>
      </div>

      {/* Under the board: the selected example's template page (the
          internal link each example used to be), and the cycle's pause /
          play. 40px row: a finger-sized target for both. */}
      <div className="mt-3 max-w-6xl mx-auto flex items-center justify-between gap-4 min-h-10">
        <Link
          to={useCase.to}
          className="inline-flex items-center min-h-10 text-body font-medium text-[var(--text-primary)] underline-offset-2 hover:underline"
        >
          {useCase.label} template →
        </Link>
        <Tooltip content={playing ? 'Pause examples' : 'Play examples'}>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={playing ? 'Pause examples' : 'Play examples'}
            onClick={() => setPlayChoice(!playing)}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </Button>
        </Tooltip>
      </div>
    </section>
  )
}
