import { idle, placeholder } from './placeholder'
import { tap } from './loader'
import { look } from './lost'
import { converse, blueprint, duo } from './empty'
import { sweep, ship, sproutColumns } from './dashMorning'
import { pushCard, flow, progress } from './dashAfternoon'
import { checklist, boxLid, lastMove } from './dashEvening'
import { lamplight, nightFocus, moonsleep } from './dashNight'
import { tierFree, tierPro, tierTeam } from './billing'
import { tickSweep, handshake, scurry } from './upsell'

// The 23 animations the app plays, in build order. Each group task replaces
// its placeholders with authored scenes; `idle` is always registered as the
// fallback for unknown names.
export const LIVE_ANIMATIONS = [
  'tap',
  'look',
  'converse',
  'blueprint',
  'duo',
  'sweep',
  'ship',
  'sprout-columns',
  'push-card',
  'flow',
  'progress',
  'checklist',
  'box-lid',
  'last-move',
  'lamplight',
  'night-focus',
  'moonsleep',
  'tier-free',
  'tier-pro',
  'tier-team',
  'tick-sweep',
  'handshake',
  'scurry',
]

// Tier badges play once, then rest with blinks (Ruling 1).
const TIER_REST = { playOnce: { restFrom: 0, blinkEveryMs: [4000, 6000] } }

export const ANIMATIONS = {
  idle,
  ...Object.fromEntries(
    LIVE_ANIMATIONS.map((name) => [name, placeholder(name, name.startsWith('tier-') ? TIER_REST : {})])
  ),
  // Authored scenes replace their placeholders.
  tap,
  look,
  converse,
  blueprint,
  duo,
  sweep,
  ship,
  'sprout-columns': sproutColumns,
  'push-card': pushCard,
  flow,
  progress,
  checklist,
  'box-lid': boxLid,
  'last-move': lastMove,
  lamplight,
  'night-focus': nightFocus,
  moonsleep,
  'tier-free': tierFree,
  'tier-pro': tierPro,
  'tier-team': tierTeam,
  'tick-sweep': tickSweep,
  handshake,
  scurry,
}
