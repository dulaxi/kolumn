import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { ANIMATIONS } from '../components/klay/scenes'
import { composeFrame } from '../components/klay/engine'

// The art is owner-approved, frame by frame (Klay remake, 2026-12). These
// fingerprints pin every composed frame — and each frame's duration — of
// every registered animation, so a refactor of the scene code can't move a
// pixel unnoticed. The playOnce config is pinned too; beat tags are
// metadata and aren't hashed.
//
// Changing art on purpose? Get the owner's approval, then update the hash
// for that animation only (the failure message prints the new one).
const FROZEN = {
  idle: 'b16443be6ed5d311',
  tap: '21907fd78ffb084c',
  look: '79556bb6ea727442',
  converse: '16f732d79aa4515f',
  blueprint: '1f4ed8230d21faf1',
  duo: 'c0e000465142e40a',
  folder: '1f29fad34ccc0284', // Projects empty state, 2026-12-12
  pick: '2526146580496642', // Boards page, no board picked (owner, 2026-12-12)
  sent: '19b4d03ca8ad5af4', // reset password, link sent (owner, 2026-12-12)
  sweep: 'b0218481095e8978',
  ship: 'dfd7ed953f0b74d9',
  'sprout-columns': '4fb719c9aa9e26d1',
  'push-card': '0682f4a94f4ffceb',
  flow: 'cf3405e4ce115da3',
  progress: 'fe412c5d12aa7c92',
  checklist: '1a8a2af1712a5f61',
  'box-lid': '4d1c4c3ac44f1ef3',
  'last-move': '5f8c777eb0457fc3',
  lamplight: '26aaa34b0ff0381a',
  'night-focus': '3ada492b5727e3f7',
  moonsleep: '6b46ed7c6d9001be',
  'tier-free': 'dbd97ccd5220cb73',
  'tier-pro': '9900e2dd2f262ef0',
  'tier-team': '487ae2397417babb',
  'tick-sweep': '7cfa89b482185817',
  handshake: '010e553b8998e25c',
  scurry: '06e8ef72917e17ea',
}

const fingerprint = (a) =>
  createHash('sha256')
    .update(JSON.stringify({ w: a.w, h: a.h, frames: a.frames.map((f) => composeFrame(a, f)), ms: a.frames.map((f) => f.ms), ...(a.playOnce && { playOnce: a.playOnce }) }))
    .digest('hex')
    .slice(0, 16)

describe('klay art is frozen', () => {
  it('pins exactly the registered animations', () => {
    expect(Object.keys(ANIMATIONS).sort()).toEqual(Object.keys(FROZEN).sort())
  })

  it.each(Object.keys(FROZEN))('%s: every composed frame and duration unchanged', (name) => {
    expect(fingerprint(ANIMATIONS[name])).toBe(FROZEN[name])
  })
})
