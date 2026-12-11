import { OVERLAY_EXIT_MS, SKELETON_WAIT_MS } from '../../constants/motion'

// One shared clock for the skeleton wait (pick 9, fix round 1, 2026-12-10).
// A cold board load passes through three loading stages (auth shell, lazy
// page shell, board skeleton), each mounting fresh skeletons. Timed per
// mount, each stage restarted the 500ms wait, so a load whose stages were
// each under 500ms showed a blank page throughout. Instead the wait runs
// from the first skeleton of a load: later skeletons wait only the
// remainder. When the last skeleton unmounts the start is kept for a short
// grace (OVERLAY_EXIT_MS) so a stage handoff doesn't restart it, then reset.
// Module state, no store imports, so `ui/` stays store-free.

let start = null
let mounted = 0
let resetTimer = null

// The wait left for a skeleton rendering now (ms). Called while rendering,
// so it only reads and seeds the clock; acquire/release do the counting.
export function skeletonWaitLeft(now = Date.now()) {
  // No skeleton committed and no handoff pending: a new load starts here.
  if (start === null || (mounted === 0 && resetTimer === null)) start = now
  return Math.max(0, SKELETON_WAIT_MS - (now - start))
}

export function acquireSkeleton() {
  if (resetTimer !== null) {
    clearTimeout(resetTimer)
    resetTimer = null
  }
  mounted += 1
}

export function releaseSkeleton() {
  mounted = Math.max(0, mounted - 1)
  if (mounted > 0) return
  resetTimer = setTimeout(() => {
    resetTimer = null
    if (mounted === 0) start = null
  }, OVERLAY_EXIT_MS)
}

// Tests only.
export function resetSkeletonClock() {
  if (resetTimer !== null) clearTimeout(resetTimer)
  start = null
  mounted = 0
  resetTimer = null
}
