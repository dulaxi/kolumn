import { CaretDown } from '@phosphor-icons/react'
import Button from '../../ui/Button'
import Menu from '../../ui/Menu'
import { useIsMobile } from '../../../hooks/useMediaQuery'

const MODES = [
  { value: 'auto', label: 'Auto', description: 'Makes changes right away. Undo anytime' },
  { value: 'ask', label: 'Ask first', description: 'Shows the plan and waits for your OK' },
]

function Picker({ label, name, open, onOpenChange, disabled, children }) {
  return (
    <Menu open={open} onOpenChange={onOpenChange} placement="top-end" panel={children} panelClassName="w-[320px]">
      <Button
        variant="ghost"
        size="sm"
        aria-label={`${name}: ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => onOpenChange(!open)}
        className="px-2 gap-1 shrink-0 max-w-[9rem] whitespace-nowrap"
      >
        <span className="truncate">{label}</span>
        <CaretDown size={16} aria-hidden="true" className="shrink-0 opacity-60" />
      </Button>
    </Menu>
  )
}

/**
 * The row's right end: what Kolumn may change (scope) and whether it asks
 * before changing it (mode). `scope` is the effective one — Selected cards
 * falls back to This board while nothing is picked. `onOpenChange(name)`
 * returns the open/close handler for one picker (the composer's one-overlay
 * rule).
 *
 * On phone widths the row can't hold "N cards" and the scope picker side by
 * side, so while cards are picked the scope picker steps aside for the
 * selection menu (owner, 2026-12-12) and returns when the selection clears.
 */
export default function ScopeModePickers({ boardName, scope, mode, hasSelection, onScope, onMode, open, onOpenChange, disabled }) {
  const scopes = [
    { value: 'board', label: 'This board', description: boardName ? `Only ${boardName}` : 'Only this board' },
    { value: 'selected', label: 'Selected cards', description: 'Only the cards you’ve picked', disabled: !hasSelection },
    { value: 'all', label: 'All boards', description: 'Anything you can edit' },
  ]
  const pick = (name, fn, value) => { fn(value); onOpenChange(name)(false) }
  const narrow = useIsMobile()
  return (
    <>
      {!(narrow && hasSelection) && <Picker
        name="Scope"
        label={scopes.find((s) => s.value === scope).label}
        open={open === 'scope'}
        onOpenChange={onOpenChange('scope')}
        disabled={disabled}
      >
        <Menu.Label>Kolumn can change</Menu.Label>
        {scopes.map((s) => (
          <Menu.Item key={s.value} selected={scope === s.value} disabled={s.disabled} description={s.description} onSelect={() => pick('scope', onScope, s.value)}>
            {s.label}
          </Menu.Item>
        ))}
      </Picker>}
      <Picker
        name="Mode"
        label={MODES.find((m) => m.value === mode).label}
        open={open === 'mode'}
        onOpenChange={onOpenChange('mode')}
        disabled={disabled}
      >
        {MODES.map((m) => (
          <Menu.Item key={m.value} selected={mode === m.value} description={m.description} onSelect={() => pick('mode', onMode, m.value)}>
            {m.label}
          </Menu.Item>
        ))}
      </Picker>
    </>
  )
}
