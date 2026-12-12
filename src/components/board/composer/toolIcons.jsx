import {
  ArrowsDownUp, Broom, CalendarCheck, ChatCircleText, ClipboardText, ClockCounterClockwise,
  ListChecks, Rows, Warning,
} from '@phosphor-icons/react'

// The catalog names its icons as strings (lib/composerTools.js stays free of
// React); this resolves them.
const ICONS = {
  ArrowsDownUp, Broom, CalendarCheck, ChatCircleText, ClipboardText, ClockCounterClockwise,
  ListChecks, Rows, Warning,
}

export function toolIcon(name) {
  const Icon = ICONS[name] || ChatCircleText
  return <Icon />
}
