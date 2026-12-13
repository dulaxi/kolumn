import { idle } from './idle'
import { tap } from './loader'
import { look } from './lost'
import { converse, blueprint, duo, folder, pick, sent } from './empty'
import { sweep, ship, sproutColumns } from './dashMorning'
import { pushCard, flow, progress } from './dashAfternoon'
import { checklist, boxLid, lastMove } from './dashEvening'
import { lamplight, nightFocus, moonsleep } from './dashNight'
import { tierFree, tierPro, tierTeam } from './billing'
import { tickSweep, handshake, scurry } from './upsell'

// The 26 animations the app plays, grouped by placement; `idle` is always
// registered as the fallback for unknown names.
export const LIVE_ANIMATIONS = [
  'tap',
  'look',
  'converse',
  'blueprint',
  'duo',
  'folder',
  'pick',
  'sent',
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

export const ANIMATIONS = {
  idle,
  tap,
  look,
  converse,
  blueprint,
  duo,
  folder,
  pick,
  sent,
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

// Own-key lookup with an idle fallback: a bare `ANIMATIONS[name]` would hand
// back Object.prototype members for names like 'constructor' or 'toString'.
export const getAnimation = (name) => (Object.hasOwn(ANIMATIONS, name) ? ANIMATIONS[name] : ANIMATIONS.idle)
