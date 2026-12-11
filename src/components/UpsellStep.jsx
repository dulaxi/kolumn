import { createRef, useRef } from 'react'
import { addDays, format } from 'date-fns'
import Button from './ui/Button'
import KlayStatic from './klay/KlayStatic'
import KlayJourney from './klay/KlayJourney'
import useKlayJourney from './klay/useKlayJourney'
import { UPSELL_REST, UPSELL_CANVAS } from './klay/scenes/upsell'

// CSS px per fine Klay pixel; each station anchor is the full scene canvas
// so resting props (KlayStatic) and the sprite (KlayJourney) align exactly.
const KLAY_PX = 2
const KLAY_W = UPSELL_CANVAS.w * KLAY_PX
const KLAY_H = UPSELL_CANVAS.h * KLAY_PX

const FEATURES = [
  {
    tag: 'For thinking',
    title: 'Chat with your boards',
    body: 'Plan sprints, draft cards, break goals into checklists.',
    rest: UPSELL_REST.chat,
  },
  {
    tag: 'For complex work',
    title: 'Agentic moves',
    body: 'Move, complete, and update columns in one sentence.',
    rest: UPSELL_REST.agentic,
  },
  {
    tag: 'For your stack',
    comingSoon: true,
    title: 'Connect your tools',
    body: 'Google Calendar, Slack, Notion, and your code.',
    rest: UPSELL_REST.tools,
  },
]

const SCENES = ['converse', 'tick-sweep', 'handshake']

/**
 * The onboarding Pro upsell. One Klay walks a continuous floor across the
 * three feature cards (KlayJourney), performing each card's scene; vacated
 * cards show their resting props (KlayStatic). Reduced motion parks him at
 * the first card, static.
 */
export default function UpsellStep({ onTryPro, onSkip }) {
  const trialEnd = format(addDays(new Date(), 7), 'MMMM d')
  const journey = useKlayJourney(FEATURES.length)
  const containerRef = useRef(null)
  const stationRefs = useRef(FEATURES.map(() => createRef())).current
  // Klay stands at a station only while performing there — during travel
  // every card shows its resting props (his walk carries no props).
  const klayAt = journey.phase === 'perform' ? journey.station : null

  return (
    <div className="flex w-full flex-1 flex-col items-center gap-9 px-4 py-10">
      <header className="flex flex-col gap-2 text-center max-w-2xl">
        <h1 className="text-hero font-[425] text-[var(--text-primary)] font-logo tracking-tight">
          Get more out of Kolumn with Pro
        </h1>
        <p className="text-body text-[var(--text-secondary)]">
          AI on every board, automations, and your tools — connected.
        </p>
      </header>

      <div ref={containerRef} className="relative w-full max-w-[900px]">
        <ul
          role="list"
          className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-default)] border border-[var(--border-default)] bg-[var(--surface-card)] rounded-3xl overflow-hidden list-none p-0 m-0"
        >
          {FEATURES.map((f, i) => {
            const active = klayAt === i
            return (
              <li key={f.title} className="flex flex-col overflow-hidden">
                <div className="flex flex-col p-6 pb-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      // The tag of the card Klay is performing at lights up in
                      // the blue upsell accent (DESIGN.md §1).
                      className={`inline-flex w-fit items-center rounded-md px-1.5 py-0.5 text-caption font-medium border border-transparent transition-colors duration-(--dur-upsell-fade) ${
                        active
                          ? 'bg-[var(--label-blue-bg)] text-[var(--text-accent)]'
                          : 'bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {f.tag}
                    </span>
                    {f.comingSoon && (
                      <span className="inline-flex w-fit items-center rounded-md px-1.5 py-0.5 font-mono text-micro leading-4 uppercase tracking-[0.06em] border border-[var(--border-default)] text-[var(--text-muted)]">
                        Coming soon
                      </span>
                    )}
                  </div>
                  <h2 className="text-[var(--text-primary)] mt-4 text-reading font-semibold">{f.title}</h2>
                  <p className="text-[var(--text-secondary)] mt-2 text-body leading-normal">{f.body}</p>
                </div>
                <div
                  className={`relative h-[170px] w-full overflow-hidden mt-2 transition-opacity duration-(--dur-upsell-fade) ${
                    active ? 'opacity-100' : 'opacity-70'
                  }`}
                  aria-hidden="true"
                >
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle, color-mix(in srgb, var(--text-primary) 12%, transparent) 1px, transparent 1px)',
                      backgroundSize: '16px 16px',
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(to bottom, var(--surface-card) 0%, transparent 40%)',
                    }}
                  />
                  <div
                    ref={stationRefs[i]}
                    data-klay-station={i}
                    className="absolute left-1/2 bottom-3 -translate-x-1/2"
                    style={{ width: KLAY_W, height: KLAY_H }}
                  >
                    {/* Resting props fade out as Klay arrives (his scene draws
                        the same props on top) but reappear INSTANTLY as he
                        leaves: the transition is on only while active, so no
                        frame shows neither his props nor the card's. */}
                    <KlayStatic
                      layers={f.rest}
                      w={UPSELL_CANVAS.w}
                      h={UPSELL_CANVAS.h}
                      px={KLAY_PX}
                      className={active ? 'opacity-0 transition-opacity duration-(--dur-upsell-fade)' : 'opacity-100'}
                    />
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
        <KlayJourney
          journey={journey}
          containerRef={containerRef}
          stationRefs={stationRefs}
          scenes={SCENES}
          px={KLAY_PX}
          canvas={UPSELL_CANVAS}
          label="Klay demonstrating Kolumn Pro features"
        />
      </div>

      <div className="mx-auto flex w-full max-w-[450px] flex-col items-center gap-3">
        <Button type="button" size="xl" onClick={onTryPro} className="w-full">
          Get Pro free for 1 week
        </Button>
        <p className="text-caption text-[var(--text-muted)]">Free until {trialEnd}. Cancel anytime.</p>
        <Button type="button" variant="ghost" size="xl" onClick={onSkip} className="w-full">
          Skip
        </Button>
      </div>
    </div>
  )
}
