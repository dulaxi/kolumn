import { ArrowElbowDownLeft, ArrowUp, CaretDown, Plus, SlidersHorizontal, Stop, Trash } from '@phosphor-icons/react'
import { CMD_TOKEN, COMPOSER_BAR, PLAIN_TOKEN } from '../../constants/composer'
import { DIALOG_ACTIONS, DIALOG_PANEL, DIALOG_TITLE } from '../../constants/dialogStyles'
import { TOOL_GROUPS } from '../../lib/composerTools'
import { cn } from '../../utils/cn'
import Button from '../../components/ui/Button'
import FilterPill from '../../components/ui/FilterPill'
import Input from '../../components/ui/Input'
import Menu from '../../components/ui/Menu'
import CardVisual from '../../components/board/CardVisual'
import SlashPanel from '../../components/board/composer/SlashPanel'
import MentionPanel from '../../components/board/composer/MentionPanel'
import ScopeModePickers from '../../components/board/composer/ScopeModePickers'
import BarTrailing from '../../components/board/composer/BarTrailing'
import { CmdMark } from '../../components/board/composer/ToolsMenu'
import { toolIcon } from '../../components/board/composer/toolIcons'

// TEMPORARY dev-only page: the board composer design review's open items
// (.superpowers/sdd/2026-12-11-board-composer-front-end/design-review-report.md),
// "Now" beside "Proposed", in both themes. Route: /sandbox/composer-review
// (behind import.meta.env.DEV in App.jsx). Delete it, its route and the
// SlashPanel / MentionPanel `className` passthrough once the owner has picked.

const noop = () => {}

function ThemeCol({ theme, children }) {
  return (
    <div data-theme={theme} className="min-w-0 rounded-xl bg-[var(--surface-page)] text-[var(--text-primary)] p-6 flex flex-col gap-6">
      <p className="font-mono text-caption text-[var(--text-secondary)]">{theme}</p>
      {children}
    </div>
  )
}

function Item({ id, n, title, note, children }) {
  return (
    <section id={id} data-review-item={id} className="py-8 border-t border-[var(--border-default)]">
      <h2 className="font-heading text-heading">{n}. {title}</h2>
      {note && <p className="mt-1 text-body text-[var(--text-secondary)] max-w-prose">{note}</p>}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <ThemeCol theme="light">{children}</ThemeCol>
        <ThemeCol theme="dark">{children}</ThemeCol>
      </div>
    </section>
  )
}

function Variant({ label, children, className }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-footnote font-medium text-[var(--text-secondary)]">{label}</p>
      <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>
    </div>
  )
}

// A static state sample with its name under it.
function State({ name, children }) {
  return (
    <div className="flex flex-col items-start gap-1">
      {children}
      <span className="font-mono text-caption text-[var(--text-secondary)]">{name}</span>
    </div>
  )
}

// ---- 4: slash / @ panels -------------------------------------------------

const SLASH_ITEMS = TOOL_GROUPS.flatMap((g) => g.items).slice(0, 4)
const MENTION_GROUPS = [
  { label: 'Cards', items: [
    { kind: 'card', id: 'c1', label: 'Set a due date', description: 'To do' },
    { kind: 'card', id: 'c2', label: 'Send the launch notes', description: 'Doing' },
  ] },
  { label: 'People', items: [{ kind: 'person', id: 'p1', name: 'Ada Lovelace' }] },
  { label: 'Sections', items: [{ kind: 'section', id: 's1', label: 'Done' }] },
]
const FLOATING = 'bg-[var(--surface-popover)] !shadow-[var(--overlay-ring),var(--shadow-overlay)]'

function BarStage({ children }) {
  return (
    <div className="w-full pt-80">
      <div className={cn(COMPOSER_BAR, 'relative h-control-lg flex items-center px-3 text-prose text-[var(--text-faint)]')}>
        {children}
      </div>
    </div>
  )
}

// ---- 7: command form blank trigger ---------------------------------------

const BLANK_NOW = { rest: '', hover: '', open: 'bg-[var(--fill-ghost-hover)]' }
const BLANK_PROPOSED = { rest: '', hover: 'bg-[var(--fill-secondary-hover)]', open: 'bg-[var(--fill-secondary-active)]' }

function BlankStates({ look }) {
  return (
    <>
      {Object.entries(look).map(([name, cls]) => (
        <State key={name} name={name}>
          <span className="inline-flex items-center gap-1.5 text-prose">
            <span className={CMD_TOKEN}>/sort</span>
            <span className={cn(PLAIN_TOKEN, 'text-[var(--text-secondary)]', cls)}>Choose a section<CaretDown size={16} /></span>
          </span>
        </State>
      ))}
    </>
  )
}

// ---- 10: hint command chip -----------------------------------------------

const HINT_OPTIONS = [
  ['Now (static)', { rest: '', hover: '', pressed: '' }],
  ['Option a: underline', { rest: '', hover: 'underline underline-offset-2', pressed: 'underline underline-offset-2 bg-[color-mix(in_srgb,var(--label-blue-bg),var(--ink)_8%)]' }],
  ['Option b: tint (needs a token first)', { rest: '', hover: 'bg-[color-mix(in_srgb,var(--label-blue-bg),var(--ink)_6%)]', pressed: 'bg-[color-mix(in_srgb,var(--label-blue-bg),var(--ink)_12%)]' }],
]

// ---- 1 + 3: card rings ---------------------------------------------------

const RING_COLOURS = [
  ['A', 'focus blue', '[--border-mark:var(--border-focus)]'],
  ['B', 'mauve', '[--border-mark:var(--color-mauve)]'],
  ['C', 'lime', '[--border-mark:var(--color-lime-dark)]'],
]
const CARD = { id: 'r', title: 'Write the launch notes', description: '', priority: 'medium', due_date: null, checklist: [], completed: false, icon: null, assignees: [] }
const MARK_STATES = [
  ['preview', 'preview', false],
  ['working', 'working', false],
  ['answer', 'answer', false],
  ['answer + selected', 'answer', true],
]
// The report's proposed widths: every mark 2px, inset like the card's focus ring.
const PROPOSED_WIDTH = '[&>div]:outline-2 [&>div]:-outline-offset-2'

function RingCards({ widths }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {MARK_STATES.map(([name, mark, selected]) => (
        <State key={name} name={name}>
          <div className={cn('w-72', widths)}>
            <CardVisual card={{ ...CARD, title: `${CARD.title} (${name})` }} mark={mark} isSelected={selected} labels={[]} interactive={false} />
          </div>
        </State>
      ))}
    </div>
  )
}

export default function ComposerReview() {
  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)]">
      <main className="max-w-screen-2xl mx-auto px-8 py-10">
        <h1 className="font-heading text-page-title">Board composer: design-review open items</h1>
        <p className="mt-2 text-body text-[var(--text-secondary)] max-w-prose">
          Temporary. Each item puts what ships now beside what the design review proposes, in both themes. Findings
          are numbered as in design-review-report.md. Pick, then this page is deleted.
        </p>

        <Item id="f4" n="4" title="Slash and @ panels: composer surface vs floating-menu surface" note="Now: --surface-card + the composer shadow; slash panel spans the bar. Proposed: --surface-popover + overlay ring and shadow (the Tools menu's), slash panel 380px from the left.">
          <Variant label="Now: slash panel">
            <BarStage><SlashPanel items={SLASH_ITEMS} active={0} onPick={noop} onHover={noop} />/so</BarStage>
          </Variant>
          <Variant label="Proposed: slash panel">
            <BarStage><SlashPanel items={SLASH_ITEMS} active={0} onPick={noop} onHover={noop} className={cn(FLOATING, 'right-auto w-[380px]')} />/so</BarStage>
          </Variant>
          <Variant label="Now: @ panel">
            <BarStage><MentionPanel groups={MENTION_GROUPS} active={0} onPick={noop} onHover={noop} />Move @se</BarStage>
          </Variant>
          <Variant label="Proposed: @ panel">
            <BarStage><MentionPanel groups={MENTION_GROUPS} active={0} onPick={noop} onHover={noop} className={FLOATING} />Move @se</BarStage>
          </Variant>
        </Item>

        <Item id="f5" n="5" title="Dropdown caret: 12px vs 16px" note="Scope, Mode and the selection's “N cards”. Proposed: 16px like Select and FilterPill, no disclosure exemption.">
          <Variant label="Now (real ScopeModePickers, 12px caret)">
            <ScopeModePickers boardName="Launch" scope="board" mode="auto" hasSelection={false} onScope={noop} onMode={noop} open={null} onOpenChange={() => noop} />
            <Button variant="ghost" size="sm">2 cards<CaretDown size={12} data-icon-exempt="disclosure" aria-hidden="true" className="text-[var(--text-secondary)]" /></Button>
          </Variant>
          <Variant label="Proposed (16px caret, secondary)">
            <Button variant="ghost" size="sm" className="px-2 gap-1">This board<CaretDown size={16} aria-hidden="true" className="opacity-60" /></Button>
            <Button variant="ghost" size="sm" className="px-2 gap-1">Auto<CaretDown size={16} aria-hidden="true" className="opacity-60" /></Button>
            <Button variant="ghost" size="sm">2 cards<CaretDown size={16} aria-hidden="true" className="opacity-60" /></Button>
          </Variant>
        </Item>

        <Item id="f6" n="6" title="Scope / Mode / “N cards”: ghost Button vs FilterPill" note="Owner call. Option b keeps the ghost Buttons and records them in §6; option a builds them on FilterPill (the app's dropdown trigger), either its filled text pill or a bare trigger.">
          <Variant label="Now / option b: ghost sm Button + caret">
            <Button variant="ghost" size="sm" className="px-2 gap-1">This board<CaretDown size={16} aria-hidden="true" className="opacity-60" /></Button>
            <Button variant="ghost" size="sm" className="px-2 gap-1">Auto<CaretDown size={16} aria-hidden="true" className="opacity-60" /></Button>
          </Variant>
          <Variant label="Option a1: FilterPill text pill (filled)">
            <FilterPill label="This board" placement="top-end"><Menu.Item>This board</Menu.Item></FilterPill>
            <FilterPill label="Auto" placement="top-end"><Menu.Item>Auto</Menu.Item></FilterPill>
          </Variant>
          <Variant label="Option a2: FilterPill with a bare triggerClassName">
            {['This board', 'Auto'].map((l) => (
              <FilterPill
                key={l}
                label={l}
                placement="top-end"
                triggerClassName="flex items-center gap-1 h-control px-2 rounded-lg text-body font-[450] text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors duration-[var(--dur-hover)] ease-hover"
                icon={<>{l}<CaretDown size={16} aria-hidden="true" className="opacity-60" /></>}
              >
                <Menu.Item>{l}</Menu.Item>
              </FilterPill>
            ))}
          </Variant>
        </Item>

        <Item id="f7" n="7" title="Command form blanks: no hover, open lighter than rest" note="Now: rest --fill-secondary, no hover, open --fill-ghost-hover (lighter). Proposed: hover --fill-secondary-hover, open --fill-secondary-active.">
          <Variant label="Now"><BlankStates look={BLANK_NOW} /></Variant>
          <Variant label="Proposed"><BlankStates look={BLANK_PROPOSED} /></Variant>
        </Item>

        <Item id="f8" n="8" title="Send: ghost ↵ vs primary ↑ (and Stop fill vs regular)" note="Owner call. Now matches the approved mockup; the chat composer uses a primary ↑. Either way it gets recorded in §6.">
          <Variant label="Now (real BarTrailing): Send · Add card · Stop">
            <BarTrailing onSubmit={noop} onStop={noop} />
            <BarTrailing addCard onSubmit={noop} onStop={noop} />
            <BarTrailing running onSubmit={noop} onStop={noop} />
          </Variant>
          <Variant label="Proposed: primary ↑ Send · Add card · Stop (regular weight)">
            <Button size="icon-sm" aria-label="Send"><ArrowUp size={20} /></Button>
            <Button size="icon-sm" aria-label="Add card"><Plus size={20} /></Button>
            <Button size="icon-sm" aria-label="Stop"><Stop size={20} /></Button>
          </Variant>
          <Variant label="Stop: fill (now) vs regular">
            <State name="fill"><Button size="icon-sm" aria-label="Stop"><Stop size={20} weight="fill" /></Button></State>
            <State name="regular"><Button size="icon-sm" aria-label="Stop"><Stop size={20} /></Button></State>
            <State name="send ↵ ghost"><Button variant="ghost" size="icon-sm" aria-label="Send"><ArrowElbowDownLeft size={20} /></Button></State>
          </Variant>
        </Item>

        <Item id="f10" n="10" title="Smart hint's command chip: hover and pressed" note="Owner call: no blue-chip hover token exists. Option b would add one to Tokens first.">
          {HINT_OPTIONS.map(([label, look]) => (
            <Variant key={label} label={label}>
              {Object.entries(look).map(([name, cls]) => (
                <State key={name} name={name}>
                  <span className="text-prose text-[var(--text-secondary)]">
                    try <span className={cn(CMD_TOKEN, 'cursor-pointer', cls)}>/week</span>
                  </span>
                </State>
              ))}
            </Variant>
          ))}
        </Item>

        <Item id="f13" n="13" title="Connector and Rename dialogs: 448px / 15px vs 400px / 14px" note="Proposed: the simple dialog's 400px (ConfirmModal), body text-body. Drawn inline here, without the Modal backdrop.">
          {[['Now: 448px, text-prose', 'max-w-md w-full', 'text-prose'], ['Proposed: 400px, text-body', 'w-[400px] max-w-full', 'text-body']].map(([label, width, body]) => (
            <Variant key={label} label={label} className="flex-col items-start">
              <div className={cn(DIALOG_PANEL, 'flex flex-col gap-3 text-left p-6', width)}>
                <h2 className={DIALOG_TITLE}>Gmail isn’t connected yet</h2>
                <p className={cn(body, 'text-[var(--text-secondary)]')}>
                  Connectors are coming. When they land, you’ll pick emails, files or events here and they’ll join this request.
                </p>
                <div className={DIALOG_ACTIONS}><Button size="sm">Got it</Button></div>
              </div>
              <div className={cn(DIALOG_PANEL, 'flex flex-col text-left p-6', width)}>
                <h2 className={`${DIALOG_TITLE} mb-4`}>Rename card</h2>
                <Input variant="large" aria-label="Card title" defaultValue="Write the launch notes" />
                <div className={`mt-6 ${DIALOG_ACTIONS}`}>
                  <Button size="sm" variant="secondary">Cancel</Button>
                  <Button size="sm">Save</Button>
                </div>
              </div>
            </Variant>
          ))}
        </Item>

        <Item id="f14" n="14" title="Deleting a saved tool: neutral trash vs red hover + Undo" note="Proposed also shows showToast.delete('Deleted /standup', undo) after the click, with Undo re-adding the tool (not drawn here).">
          {[['Now: hover is the neutral ghost hover', 'bg-[var(--fill-ghost-hover)]'], ['Proposed: hover turns the trash red', 'bg-[var(--fill-ghost-hover)] text-[var(--text-danger)]']].map(([label, hover]) => (
            <Variant key={label} label={label} className="flex-col items-stretch">
              {[['rest', ''], ['trash hovered', hover]].map(([name, cls]) => (
                <State key={name} name={name}>
                  <div className="relative w-[380px] rounded-menu bg-[var(--surface-popover)] shadow-[var(--overlay-ring),var(--shadow-overlay)] p-1.5">
                    <Menu.Item icon={toolIcon('Lightning')} description="Summarise yesterday's changes" shortcut={<CmdMark cmd="/standup" />} className="pr-10">
                      Stand-up
                    </Menu.Item>
                    <Button variant="ghost" size="icon-sm" aria-label="Delete /standup" className={cn('absolute right-2.5 top-1/2 -translate-y-1/2', cls)}>
                      <Trash size={20} />
                    </Button>
                  </div>
                </State>
              ))}
            </Variant>
          ))}
        </Item>

        {RING_COLOURS.map(([letter, name, colour]) => (
          <Item key={letter} id={`f1-3-${letter}`} n={`1 + 3 (${letter})`} title={`Card mark rings in ${name}`} note="Now widths: preview 1.5px dashed, working / answer 2px solid at a 1px inset. Proposed widths: all 2px at the card focus ring's 2px inset.">
            <div className={colour}>
              <Variant label="Keyboard focus, for reference (2px --border-focus, inset 2px)">
                <div className="w-72 [--border-mark:var(--border-focus)] [&>div]:outline-2 [&>div]:-outline-offset-2 [&>div]:outline-[var(--border-mark)]">
                  <CardVisual card={{ ...CARD, title: 'Focused card' }} labels={[]} interactive={false} />
                </div>
              </Variant>
              <div className="mt-6"><Variant label="Now widths"><RingCards /></Variant></div>
              <div className="mt-6"><Variant label="Proposed widths (all 2px)"><RingCards widths={PROPOSED_WIDTH} /></Variant></div>
            </div>
          </Item>
        ))}

        <p className="py-8 border-t border-[var(--border-default)] text-footnote text-[var(--text-secondary)]">
          <SlidersHorizontal size={16} className="inline align-text-bottom" /> Not on this page: 2, 9, 20 and the pickers' existence are recorded in DESIGN.md; 15 (waveform timings) and 19 (touch selection) are owner calls without a visual.
        </p>
      </main>
    </div>
  )
}
