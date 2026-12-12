import { ArrowElbowDownLeft, ArrowSquareOut, At, CalendarBlank, CaretDown, CaretLeft, CaretUp, Cursor, Microphone, PencilSimple, Plus, SelectionPlus, SlidersHorizontal, Tag, UserPlus, X } from '@phosphor-icons/react'
import { CARD_TOKEN, COMPOSER_BAR, COMPOSER_TEXT } from '../../constants/composer'
import { TOOL_GROUPS } from '../../lib/composerTools'
import { cn } from '../../utils/cn'
import Button from '../../components/ui/Button'
import Menu from '../../components/ui/Menu'
import { PANEL_SURFACE } from '../../components/ui/Popover'
import CommandForm from '../../components/board/composer/CommandForm'
import ComposerChips from '../../components/board/composer/ComposerChips'
import SlashPanel from '../../components/board/composer/SlashPanel'
import ScopeModePickers from '../../components/board/composer/ScopeModePickers'
import BarTrailing from '../../components/board/composer/BarTrailing'

// TEMPORARY dev-only page: the board composer's second design review
// (.superpowers/sdd/2026-12-11-board-composer-front-end/design-review-2.md),
// findings 1–6 drawn as Now beside the options, in both themes. Route:
// /sandbox/composer-review-2 (behind import.meta.env.DEV in App.jsx).
// Delete it and its route once the owner has picked.

const noop = () => {}

// `row` lays the variants side by side (phone-width items); `stacked` puts
// the dark column under the light one when a row needs the full width.
function ThemeCol({ theme, row, children }) {
  return (
    <div data-theme={theme} className="min-w-0 rounded-xl bg-[var(--surface-page)] text-[var(--text-primary)] p-6 flex flex-col gap-6">
      <p className="font-mono text-caption text-[var(--text-secondary)]">{theme}</p>
      <div className={cn('flex gap-6', row ? 'flex-row flex-wrap items-start' : 'flex-col')}>{children}</div>
    </div>
  )
}

function Item({ id, n, title, note, row, stacked, children }) {
  return (
    <section id={id} data-review-item={id} className="py-8 border-t border-[var(--border-default)]">
      <h2 className="font-heading text-heading">{n}. {title}</h2>
      {note && <p className="mt-1 text-body text-[var(--text-secondary)] max-w-prose">{note}</p>}
      <div className={cn('mt-4 grid gap-4', stacked ? 'grid-cols-1 justify-items-start' : 'grid-cols-2')}>
        <ThemeCol theme="light" row={row}>{children}</ThemeCol>
        <ThemeCol theme="dark" row={row}>{children}</ThemeCol>
      </div>
    </section>
  )
}

function Variant({ label, children, className }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-footnote font-medium text-[var(--text-secondary)]">{label}</p>
      <div className={cn('flex flex-wrap items-start gap-3', className)}>{children}</div>
    </div>
  )
}

// A 375px phone screen: a few faint board cards behind whatever is drawn.
function Phone({ height = 520, children, className }) {
  return (
    <div className={cn('relative w-[375px] shrink-0 overflow-hidden rounded-2xl bg-[var(--surface-page)] shadow-[var(--overlay-ring)]', className)} style={{ height }}>
      <div className="p-4 flex flex-col gap-3" aria-hidden="true">
        {['Welcome to Kolumn', 'Try labels', 'Set a due date'].map((t) => (
          <div key={t} className="h-24 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3 text-body font-medium">{t}</div>
        ))}
      </div>
      {children}
    </div>
  )
}

// ---- 1: a submenu inside the phone bottom sheet --------------------------
// Popover's sheet look, drawn in place (data-sheet gives Menu rows the
// sheet's 40px / 15px).

function Sheet({ children }) {
  return (
    <>
      <div className="absolute inset-0 bg-[var(--overlay-backdrop)]" aria-hidden="true" />
      <div data-sheet className="absolute inset-x-0 bottom-0 rounded-t-menu bg-[var(--surface-popover)] px-1.5 pb-2 shadow-[var(--overlay-ring),var(--shadow-overlay)]">
        <div className="h-8 grid place-items-center" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-[var(--border-default)]" />
        </div>
        {children}
      </div>
    </>
  )
}

const DUE = ['Today', 'Tomorrow', 'Next week', 'No date']
// Lines an inline item's label up with its parent row's label: px-2.5 + the 20px icon + gap-2.
const INDENT = 'pl-[38px]'

function DrillIn() {
  return (
    <Sheet>
      <Menu.Item icon={<CaretLeft />}>Back</Menu.Item>
      <Menu.Divider />
      <Menu.Label>Set due date</Menu.Label>
      {DUE.map((d) => <Menu.Item key={d}>{d}</Menu.Item>)}
    </Sheet>
  )
}

function InlineExpand() {
  return (
    <Sheet>
      <Menu.Label>2 cards</Menu.Label>
      <Menu.Item icon={<CalendarBlank />} className="bg-[var(--fill-ghost-hover)]">
        <span className="flex items-center justify-between">Set due date<CaretUp size={16} className="text-[var(--text-secondary)]" /></span>
      </Menu.Item>
      {DUE.map((d) => <Menu.Item key={d} className={INDENT}>{d}</Menu.Item>)}
      <Menu.Sub label="Assign" icon={<UserPlus />}>{null}</Menu.Sub>
      <Menu.Sub label="Label" icon={<Tag />}>{null}</Menu.Sub>
      <Menu.Divider />
      <Menu.Item icon={<X />}>Clear selection</Menu.Item>
    </Sheet>
  )
}

// ---- 2: the card menu at the pointer, near the viewport's corner ---------

function CardMenuPanel({ className, style }) {
  return (
    <div className={cn('absolute w-[260px]', PANEL_SURFACE, className)} style={style}>
      <Menu.Item icon={<SelectionPlus />} shortcut="⌘ click">Add to selection</Menu.Item>
      <Menu.Divider />
      <Menu.Item icon={<ArrowSquareOut />}>Open card</Menu.Item>
      <Menu.Item icon={<PencilSimple />}>Rename</Menu.Item>
    </div>
  )
}

// The pointer sits 280px in, 210px down a 380 × 260 "viewport".
const FRAME = { w: 380, h: 260 }
const POINTER = { x: 280, y: 210 }

function EdgeFrame({ flipped }) {
  return (
    <div className="relative w-[380px] h-[260px] shrink-0 overflow-hidden rounded-lg bg-[var(--surface-page)] outline outline-2 outline-dashed outline-[var(--ink-soft)]">
      <div className="absolute left-[160px] top-[150px] w-[200px] h-24 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3 text-body font-medium" aria-hidden="true">
        Ship the beta
      </div>
      <CardMenuPanel
        className="z-10"
        style={flipped ? { right: FRAME.w - POINTER.x, bottom: FRAME.h - POINTER.y } : { left: POINTER.x, top: POINTER.y }}
      />
      <Cursor size={20} weight="fill" className="absolute z-20 text-[var(--text-primary)]" style={{ left: POINTER.x - 3, top: POINTER.y - 2 }} />
      <span className="absolute left-2 top-1.5 font-mono text-caption text-[var(--text-secondary)]">viewport edge ↘</span>
    </div>
  )
}

// ---- 3: /sort form carets beside the pickers ------------------------------

const SORT = TOOL_GROUPS.flatMap((g) => g.items).find((t) => t.cmd === '/sort')
const SORT_VALUES = { column: 'To do', field: 'Due date' }

function SortRow({ proposed }) {
  return (
    <div className="w-[720px] max-w-full">
      <div className={cn(COMPOSER_BAR, 'p-2')}>
        <div className={cn('flex items-center gap-2 py-px', proposed && '[&_[aria-haspopup]_svg]:opacity-60')}>
          <div className="flex-1 min-w-0">
            <CommandForm tool={SORT} values={SORT_VALUES} columns={['To do', 'Doing', 'Done']} cards={[]} onChange={noop} onLeave={noop} onRun={noop} />
          </div>
          <BarTrailing onSubmit={noop} onStop={noop} />
        </div>
      </div>
      <div className="flex items-center gap-1 mt-1.5">
        <div className="flex-1" />
        <ScopeModePickers boardName="Launch" scope="board" mode="auto" hasSelection={false} onScope={noop} onMode={noop} open={null} onOpenChange={() => noop} />
      </div>
    </div>
  )
}

// ---- 4: phone composer with two picked cards ------------------------------

const CHIP_CARDS = [{ id: 'a', title: 'Try labels' }, { id: 'b', title: 'Set a due date' }]
const FIELD = cn(COMPOSER_TEXT, 'py-[3.5px] block')

function Field() {
  return <div className={cn(FIELD, 'flex-1 min-w-0 text-[var(--text-faint)]')}>Ask about</div>
}

// The phone row under the bar while cards are picked: + Tools @ mic · 2 cards · Auto.
function PhoneRow() {
  return (
    <div className="flex items-center gap-1 mt-1.5 min-w-0">
      <Button variant="ghost" size="icon-sm" aria-label="Add to the board"><Plus size={20} /></Button>
      <Button variant="ghost" size="icon-sm" aria-label="Tools"><SlidersHorizontal size={20} /></Button>
      <Button variant="ghost" size="icon-sm" aria-label="Mention"><At size={20} /></Button>
      <Button variant="ghost" size="icon-sm" aria-label="Voice input"><Microphone size={20} /></Button>
      <Button variant="ghost" size="sm" className="px-2 gap-1 shrink-0">2 cards<CaretDown size={16} aria-hidden="true" className="shrink-0 opacity-60" /></Button>
      <div className="flex-1" />
      <Button variant="ghost" size="sm" className="px-2 gap-1 shrink-0">Auto<CaretDown size={16} aria-hidden="true" className="shrink-0 opacity-60" /></Button>
    </div>
  )
}

function PhoneComposer({ layout }) {
  const chips = <ComposerChips cards={CHIP_CARDS} files={[]} onRemoveCard={noop} onRemoveFile={noop} />
  return (
    <div className="w-[375px] shrink-0 rounded-2xl bg-[var(--surface-page)] px-3 py-3 shadow-[var(--overlay-ring)]">
      <div className={cn(COMPOSER_BAR, 'p-2')}>
        {layout === 'now' && (
          <div className="flex items-end gap-2 py-px">{chips}<Field /><BarTrailing onSubmit={noop} onStop={noop} /></div>
        )}
        {layout === 'row' && (
          <>
            <div className="[&>[data-composer-chips]]:max-w-none mb-1">{chips}</div>
            <div className="flex items-end gap-2 py-px"><Field /><BarTrailing onSubmit={noop} onStop={noop} /></div>
          </>
        )}
        {layout === 'overflow' && (
          <div className="flex items-end gap-2 py-px">
            <div className="flex items-center gap-1 shrink-0 min-h-7 [&>[data-composer-chips]]:max-w-none">
              <ComposerChips cards={CHIP_CARDS.slice(0, 1)} files={[]} onRemoveCard={noop} onRemoveFile={noop} />
              <span className={cn(CARD_TOKEN, 'pr-1.5')}>+1</span>
            </div>
            <Field /><BarTrailing onSubmit={noop} onStop={noop} />
          </div>
        )}
      </div>
      <PhoneRow />
    </div>
  )
}

// ---- 5: slash list on touch -------------------------------------------------

const SLASH_ITEMS = TOOL_GROUPS.flatMap((g) => g.items).slice(0, 4)

function SlashStage({ hideFooter }) {
  return (
    <div className="w-[375px] shrink-0 rounded-2xl bg-[var(--surface-page)] px-3 pb-3 pt-[300px] shadow-[var(--overlay-ring)]">
      <div className={cn(COMPOSER_BAR, 'relative p-2', hideFooter && '[&_[role=listbox]>div:last-child]:hidden')}>
        <SlashPanel items={SLASH_ITEMS} active={0} onPick={noop} onHover={noop} />
        <div className="flex items-end gap-2 py-px">
          <div className={cn(FIELD, 'flex-1 min-w-0')}>/</div>
          <BarTrailing onSubmit={noop} onStop={noop} />
        </div>
      </div>
    </div>
  )
}

// ---- 6: tooltips on the composer's icon buttons -----------------------------
// Tooltip's own look (ui/Tooltip.jsx), drawn open in place of the hover.

function StaticTip({ content, shortcut, children }) {
  return (
    <span className="relative inline-flex">
      {children}
      {content && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 flex items-center gap-2 px-2 py-[3px] text-footnote font-normal text-[var(--tooltip-fg)] bg-[var(--tooltip-bg)] rounded-md shadow-sm whitespace-nowrap">
          {content}
          {shortcut && <span className="text-caption opacity-[0.57]">{shortcut}</span>}
        </span>
      )}
    </span>
  )
}

const TIPS = [
  ['plus', 'Add files and context'],
  ['at', 'Mention a card'],
  ['mic', 'Voice'],
  ['send', 'Send', '↵'],
]

function IconRow({ tip }) {
  const t = TIPS.find(([k]) => k === tip)
  const wrap = (key, node) => <StaticTip content={t?.[0] === key ? t[1] : null} shortcut={t?.[0] === key ? t[2] : null}>{node}</StaticTip>
  return (
    <div className="pt-10 pl-14 w-[316px]">
      <div className={cn(COMPOSER_BAR, 'p-2 flex items-center gap-2')}>
        <div className={cn(FIELD, 'flex-1 min-w-0 text-[var(--text-faint)]')}>Add a card or ask</div>
        {wrap('send', <Button variant="ghost" size="icon-sm" aria-label="Send"><ArrowElbowDownLeft size={20} /></Button>)}
      </div>
      <div className="flex items-center gap-1 mt-1.5">
        {wrap('plus', <Button variant="ghost" size="icon-sm" aria-label="Add to the board"><Plus size={20} /></Button>)}
        <Button variant="ghost" size="sm" className="px-2 gap-1"><SlidersHorizontal size={20} />Tools</Button>
        {wrap('at', <Button variant="ghost" size="icon-sm" aria-label="Mention"><At size={20} /></Button>)}
        {wrap('mic', <Button variant="ghost" size="icon-sm" aria-label="Voice input"><Microphone size={20} /></Button>)}
      </div>
    </div>
  )
}

export default function ComposerReview2() {
  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)]">
      <main className="max-w-[1760px] mx-auto px-8 py-10">
        <h1 className="font-heading text-page-title">Board composer: design review 2</h1>
        <p className="mt-2 text-body text-[var(--text-secondary)] max-w-prose">
          Temporary. Findings numbered as in design-review-2.md, what ships now beside the options, in both themes. Pick, then this page is deleted.
        </p>

        <Item id="f1" row n="1" title="A submenu inside the phone bottom sheet" note="Now the submenu opens off the left edge (x −200 to 0) and can't be seen. (a) Drill-in: the sheet swaps to the submenu's items under a Back row. (b) Inline expand: the items open indented under their row.">
          <Variant label="(a) Drill-in" className="flex-nowrap">
            <Phone height={470}><DrillIn /></Phone>
          </Variant>
          <Variant label="(b) Inline expand" className="flex-nowrap">
            <Phone height={470}><InlineExpand /></Phone>
          </Variant>
        </Item>

        <Item id="f2" row n="2" title="The card menu at the pointer, near the bottom-right edge" note="Right-click a card near the window's corner. Now the menu opens below-right of the pointer and is cut off. Proposed: it flips up and left so it stays inside.">
          <Variant label="Now: cut off"><EdgeFrame /></Variant>
          <Variant label="Proposed: flipped inside"><EdgeFrame flipped /></Variant>
        </Item>

        <Item id="f3" n="3" title="/sort form carets: full ink vs 60%" note="The form's blank carets above the Scope / Mode pickers, whose carets are 60%.">
          <Variant label="Now: blank carets at full ink"><SortRow /></Variant>
          <Variant label="Proposed: 60%, like the pickers"><SortRow proposed /></Variant>
        </Item>

        <Item id="f4" row stacked n="4" title="Phone composer with two picked cards" note="375px. Now the chips take a column beside the field and stack.">
          <Variant label="Now: chips beside the field" className="flex-nowrap"><PhoneComposer layout="now" /></Variant>
          <Variant label="(a) Chips on their own row above the field" className="flex-nowrap"><PhoneComposer layout="row" /></Variant>
          <Variant label="(b) One line: first chip + “+1”" className="flex-nowrap"><PhoneComposer layout="overflow" /></Variant>
        </Item>

        <Item id="f5" row n="5" title="Slash list footer on touch: shown vs hidden" note="375px. The footer gives keyboard instructions a phone can't use.">
          <Variant label="Now: footer shown"><SlashStage /></Variant>
          <Variant label="Proposed: hidden on touch"><SlashStage hideFooter /></Variant>
        </Item>

        <Item id="f6" row stacked n="6" title="Composer icon buttons: no tooltip vs Tooltip" note="Drawn open (each appears on hover after 300ms, one at a time).">
          <Variant label="Now: no tooltips"><IconRow /></Variant>
          <Variant label="Proposed: Tooltip on each icon-only button" className="flex-nowrap">
            {TIPS.map(([k]) => <IconRow key={k} tip={k} />)}
          </Variant>
        </Item>
      </main>
    </div>
  )
}
