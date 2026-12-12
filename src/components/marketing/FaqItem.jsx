import { useState } from 'react'
import { Plus, Minus } from '@phosphor-icons/react'

// Accordion item for the FAQ section. All items start collapsed; each
// owns its own open/closed state so multiple can be expanded at once.
// Animation uses the CSS Grid 0fr→1fr trick on the content row so the
// transition runs against the content's natural height — no JS height
// measurement, no library, just one transition rule.
//
// Row metrics match claude.com's FAQ (DESIGN.md §9, decided 2026-12-07):
// 32px row padding (28 on a phone), 19px heading-font question, 17px
// answer, a 0.5px divider, and plus → minus rather than a rotated ×.
// Hover (owner pick 2026-12-12, the quieter of the two): the plus/minus
// darkens from --text-secondary to --text-primary, as on claude.com; the
// icon is regular weight like every other icon.
export default function FaqItem({ question, answer, index }) {
  const [open, setOpen] = useState(false)
  const panelId = `faq-panel-${index}`
  const headerId = `faq-header-${index}`
  return (
    <div className="border-b-[0.5px] border-[var(--border-default)]">
      <h3>
      <button
        type="button"
        id={headerId}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 py-7 sm:py-8 text-left group cursor-pointer"
      >
        <span className="font-heading font-[425] text-heading text-[var(--text-primary)] tracking-tight leading-snug">
          {question}
        </span>
        <span
          aria-hidden="true"
          className="shrink-0 w-5 h-5 flex items-center justify-center text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors duration-(--dur-hover-long)"
        >
          {open ? <Minus size={20} /> : <Plus size={20} />}
        </span>
      </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-(--dur-expand) ease-decelerate ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <p className="pb-7 sm:pb-8 pr-10 text-reading text-[var(--text-secondary)]">
            {answer}
          </p>
        </div>
      </div>
    </div>
  )
}
