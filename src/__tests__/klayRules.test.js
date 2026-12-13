import { describe, it, expect } from 'vitest'
import { ANIMATIONS, LIVE_ANIMATIONS } from '../components/klay/scenes/index'
import { KLAY_W, KLAY_H, PALETTE, face } from '../components/klay/engine'

// Rule tests guarding every Klay scene against the character bible. Each rule
// is a small pure checker returning a list of problems; it runs over every
// registered animation AND over a deliberately-bad fixture, so a rule that
// can't fail is caught.

const DASHBOARD = [
  'sweep', 'ship', 'sprout-columns', 'push-card', 'flow', 'progress',
  'checklist', 'box-lid', 'last-move', 'lamplight', 'night-focus', 'moonsleep',
]

// Every live name must be assigned a timing band (Ruling 3).
const BANDS = {
  tap: 'loader',
  look: 'medium', converse: 'upsell', blueprint: 'medium', duo: 'medium', folder: 'medium', pick: 'medium', sent: 'medium',
  sweep: 'medium', ship: 'medium', 'sprout-columns': 'medium', 'push-card': 'medium',
  flow: 'medium', progress: 'medium', checklist: 'medium', 'box-lid': 'medium',
  'last-move': 'medium', lamplight: 'medium', 'night-focus': 'medium', moonsleep: 'medium',
  'tier-free': 'tier', 'tier-pro': 'tier', 'tier-team': 'tier',
  'tick-sweep': 'upsell', handshake: 'upsell', scurry: 'scurry',
}

const sum = (frames) => frames.reduce((t, f) => t + f.ms, 0)
const layersOf = (anim) => anim.frames.flatMap((f, i) => (f.layers ?? []).map((l) => ({ l, i })))
const has = (rows, ch) => rows.some((r) => r.includes(ch))
const inRange = (n, [lo, hi]) => n >= lo && n <= hi

// ---- checkers (each returns string[] of problems) -------------------------
const checkers = {
  noMauveInLayers: (anim) =>
    layersOf(anim)
      .filter(({ l }) => has(l.art, 'm') || has(l.art, 'M'))
      .map(({ i }) => `frame ${i}: layer uses mauve`),

  kOnlyAsEyes: (anim) =>
    layersOf(anim)
      .filter(({ l }) => !l.eyes && has(l.art, 'k'))
      .map(({ i }) => `frame ${i}: layer uses k without eyes:true`),

  // Mushroom (`eyes: true`) layers are not blinked by the runtime (Ruling 7);
  // a scene authors their blink in their own colours. So a blink frame is
  // either Klay's (eyeless pose) or a teammate's (Klay's eyes open, an
  // eyes:true layer drawn with its eyes shut — no `k`).
  blinkFrames: (anim) =>
    anim.frames.flatMap((f, i) => {
      if (f.beat !== 'blink') return []
      const bad = []
      const layerBlinks = (f.layers ?? []).some((l) => l.eyes && !has(l.art, 'k'))
      if (f.klay && has(f.klay.pose, 'k') && !layerBlinks) bad.push(`frame ${i}: blink pose still has eyes`)
      if (!inRange(f.ms, [120, 160])) bad.push(`frame ${i}: blink ms ${f.ms} not in 120-160`)
      return bad
    }),

  glyphsInPalette: (anim) => {
    const bad = []
    anim.frames.forEach((f, i) => {
      const rows = [...(f.klay?.pose ?? []), ...(f.layers ?? []).flatMap((l) => l.art)]
      for (const ch of new Set(rows.join(''))) {
        if (ch !== '.' && !Object.hasOwn(PALETTE, ch)) bad.push(`frame ${i}: glyph '${ch}' not in PALETTE`)
      }
    })
    return bad
  },

  fitsCanvas: (anim) => {
    const bad = []
    anim.frames.forEach((f, i) => {
      if (f.klay) {
        const w = f.klay.pose[0].length
        const lift = f.klay.lift ?? 0
        if (f.klay.x < 0 || f.klay.x + w > anim.w) bad.push(`frame ${i}: klay x out of canvas`)
        if (lift < 0 || lift + KLAY_H > anim.h) bad.push(`frame ${i}: klay lift out of canvas`)
      }
      for (const l of f.layers ?? []) {
        const lw = Math.max(...l.art.map((r) => r.length))
        if (l.x < 0 || l.y < 0 || l.x + lw > anim.w || l.y + l.art.length > anim.h)
          bad.push(`frame ${i}: layer out of canvas`)
      }
    })
    return bad
  },

  dashboardFacesLeft: (anim, name) =>
    DASHBOARD.includes(name)
      ? anim.frames.flatMap((f, i) => (f.klay && f.klay.facing !== 'left' ? [`frame ${i}: not facing left`] : []))
      : [],

  // Eyes never touch the silhouette edge: on Klay's own composed rows (pose
  // after face()), every `k` has `k`/`m`/`M` on both sides. An ink eye on the
  // edge vanishes into the dark page and the head reads as notched. Blink
  // frames have no `k`, so they pass trivially.
  eyesInside: (anim) =>
    anim.frames.flatMap((f, i) => {
      if (!f.klay) return []
      const rows = face(f.klay.pose, f.klay.facing)
      const bad = []
      rows.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          if (r[x] !== 'k') continue
          for (const n of [r[x - 1] ?? '.', r[x + 1] ?? '.'])
            if (!'kmM'.includes(n)) { bad.push(`frame ${i}: eye at row ${y} col ${x} touches the edge`); return }
        }
      })
      return bad
    }),

  creamHasEdge: (anim) =>
    layersOf(anim)
      .filter(({ l }) => has(l.art, 'C') && !has(l.art, 'S') && !has(l.art, 'K'))
      .map(({ i }) => `frame ${i}: cream layer has no S/K edge`),

  timingBand: (anim, name, bands = BANDS) => {
    const band = bands[name]
    if (!band) return [`${name} has no band`]
    const total = sum(anim.frames)
    const blinks = anim.frames.filter((f) => f.beat === 'blink')
    const firstAct = (() => {
      let t = 0
      for (const f of anim.frames) {
        if (f.beat === 'act') return t
        t += f.ms
      }
      return null
    })()
    const bad = []
    if (band === 'loader' && !inRange(total, [1000, 2000])) bad.push(`loader total ${total}`)
    if (band === 'medium') {
      if (!inRange(total, [4000, 8000])) bad.push(`medium total ${total}`)
      const calm = sum(anim.frames.filter((f) => f.beat === 'hold' || f.beat === 'blink'))
      if (calm / total < 0.7) bad.push(`hold+blink share ${(calm / total).toFixed(2)} < 0.7`)
      if (!inRange(blinks.length, [1, 2])) bad.push(`${blinks.length} blink frames`)
    }
    if (band === 'upsell') {
      if (total > 4200) bad.push(`upsell total ${total} > 4200`)
      if (firstAct === null || firstAct > 500) bad.push(`first act at ${firstAct}`)
    }
    if (band === 'scurry' && !(anim.frames.length === 2 && anim.frames.every((f) => f.ms === 150)))
      bad.push('scurry must be exactly 2 frames x 150 ms')
    if (band === 'tier') {
      const rest = anim.playOnce?.restFrom
      if (!anim.playOnce) bad.push('tier has no playOnce')
      else {
        const pass = sum(anim.frames.slice(0, rest))
        if (pass > 2000) bad.push(`action pass ${pass} > 2000`)
        if (!inRange(anim.playOnce.blinkEveryMs?.[0], [4000, 6000]) || !inRange(anim.playOnce.blinkEveryMs?.[1], [4000, 6000]))
          bad.push('blinkEveryMs outside 4000-6000')
      }
    }
    return bad
  },
}

// ---- deliberately bad fixtures: each rule must reject its own ------------
const GOOD_POSE = ['kk', 'mm']
const EYELESS = ['mm', 'mm']
const fr = (o = {}) => ({ klay: { pose: GOOD_POSE, x: 0, facing: 'left' }, ms: 1000, beat: 'hold', ...o })
const base = { w: 24, h: 28 }
const fixtures = {
  noMauveInLayers: { ...base, frames: [fr({ layers: [{ art: ['mm'], x: 0, y: 0 }] })] },
  kOnlyAsEyes: { ...base, frames: [fr({ layers: [{ art: ['kk'], x: 0, y: 0 }] })] },
  blinkFrames: { ...base, frames: [fr({ beat: 'blink', ms: 300 })] },
  glyphsInPalette: { ...base, frames: [fr({ layers: [{ art: ['C?'], x: 0, y: 0 }] })] },
  fitsCanvas: { ...base, frames: [fr({ layers: [{ art: ['CC'], x: 23, y: 0 }] })] },
  dashboardFacesLeft: { ...base, frames: [fr({ klay: { pose: GOOD_POSE, x: 0, facing: 'right' } })] },
  creamHasEdge: { ...base, frames: [fr({ layers: [{ art: ['CC'], x: 0, y: 0 }] })] },
  eyesInside: { ...base, frames: [fr({ klay: { pose: ['mmkk', 'mmmm'], x: 0 } })] },
  timingBand: { ...base, frames: [fr({ ms: 9000 })] },
}
const fixtureName = { dashboardFacesLeft: 'sweep', timingBand: 'tap' }

describe('klay rule checkers bite on bad fixtures', () => {
  for (const [rule, fixture] of Object.entries(fixtures)) {
    it(`${rule} rejects its bad fixture`, () => {
      expect(checkers[rule](fixture, fixtureName[rule] ?? 'tap').length).toBeGreaterThan(0)
    })
  }

  it('accepts a well-formed eyeless blink and eyes:true mushroom layer', () => {
    const ok = {
      ...base,
      frames: [
        fr({ layers: [{ art: ['kk'], x: 0, y: 0, eyes: true }] }),
        fr({ beat: 'blink', ms: 140, klay: { pose: EYELESS, x: 0, facing: 'left' } }),
      ],
    }
    expect(checkers.kOnlyAsEyes(ok)).toEqual([])
    expect(checkers.blinkFrames(ok)).toEqual([])
  })

  it('blinkFrames accepts a teammate blink (eyes:true layer with no k), rejects an open-eyed one', () => {
    const shut = fr({ beat: 'blink', ms: 140, layers: [{ art: ['CC'], x: 0, y: 0, eyes: true }] })
    const open = fr({ beat: 'blink', ms: 140, layers: [{ art: ['kk'], x: 0, y: 0, eyes: true }] })
    const plain = fr({ beat: 'blink', ms: 140, layers: [{ art: ['CC'], x: 0, y: 0 }] })
    expect(checkers.blinkFrames({ ...base, frames: [shut] })).toEqual([])
    expect(checkers.blinkFrames({ ...base, frames: [open] }).length).toBeGreaterThan(0)
    expect(checkers.blinkFrames({ ...base, frames: [plain] }).length).toBeGreaterThan(0)
  })

  it('eyesInside accepts an eye with mauve on both sides, in either facing', () => {
    const inset = ['mkkm', 'mmmm']
    expect(checkers.eyesInside(anim([fr({ klay: { pose: inset, x: 0 } })]))).toEqual([])
    expect(checkers.eyesInside(anim([fr({ klay: { pose: inset, x: 0, facing: 'left' } })]))).toEqual([])
  })

  // One fault per fixture: each violates exactly one sub-check.
  const f = (beat, ms) => fr({ beat, ms })
  const anim = (frames, extra = {}) => ({ ...base, ...extra, frames })
  const tier = (frames, blinkEveryMs = [4000, 6000]) => anim(frames, { playOnce: { restFrom: 1, blinkEveryMs } })
  const singleFault = {
    'blink: eyeless but 300 ms': ['blinkFrames', anim([fr({ beat: 'blink', ms: 300, klay: { pose: EYELESS, x: 0, facing: 'left' } })]), 'tap'],
    'blink: has k at 140 ms': ['blinkFrames', anim([fr({ beat: 'blink', ms: 140 })]), 'tap'],
    'loader too short': ['timingBand', anim([f('hold', 500), f('act', 400)]), 'tap'],
    'loader too long': ['timingBand', anim([f('hold', 1500), f('act', 600)]), 'tap'],
    'upsell total > 4200, first act <= 500': ['timingBand', anim([f('hold', 300), f('act', 4000)]), 'converse'],
    'upsell first act > 500, total ok': ['timingBand', anim([f('hold', 800), f('act', 1000)]), 'converse'],
    'scurry wrong frame count': ['timingBand', anim([f('act', 150), f('act', 150), f('act', 150)]), 'scurry'],
    'scurry wrong ms': ['timingBand', anim([f('act', 150), f('act', 200)]), 'scurry'],
    'tier pass > 2000, blinkEveryMs ok': ['timingBand', tier([f('act', 2500), f('hold', 1000)]), 'tier-free'],
    'tier blinkEveryMs out of range, pass ok': ['timingBand', tier([f('act', 1500), f('hold', 1000)], [1000, 2000]), 'tier-free'],
    'medium total out of range': ['timingBand', anim([f('hold', 2000), f('blink', 140), f('act', 500)]), 'sweep'],
    'medium hold+blink share < 70%': ['timingBand', anim([f('hold', 1500), f('blink', 140), f('act', 4000)]), 'sweep'],
    'medium 0 blinks': ['timingBand', anim([f('hold', 5000), f('act', 500)]), 'sweep'],
    'medium 3 blinks': ['timingBand', anim([f('hold', 5000), f('blink', 140), f('blink', 140), f('blink', 140)]), 'sweep'],
  }
  for (const [label, [rule, a, name]] of Object.entries(singleFault)) {
    it(`rejects ${label}`, () => {
      expect(checkers[rule](a, name).length).toBeGreaterThan(0)
    })
  }

  it('accepts a good loader', () => {
    expect(checkers.timingBand(anim([f('hold', 600), f('act', 600)]), 'tap')).toEqual([])
  })
})

describe('klay band registry', () => {
  it('BANDS covers exactly the live animations', () => {
    expect(Object.keys(BANDS).sort()).toEqual([...LIVE_ANIMATIONS].sort())
  })
  it('tier-* names use the tier band', () => {
    for (const n of LIVE_ANIMATIONS) expect(n.startsWith('tier-')).toBe(BANDS[n] === 'tier')
  })
  it('klay canvas constants are what the checkers assume', () => {
    expect([KLAY_W, KLAY_H]).toEqual([24, 28])
  })
})

describe('klay scene rules (every live animation)', () => {
  const real = LIVE_ANIMATIONS
  const titles = {
    noMauveInLayers: 'layers never use mauve',
    kOnlyAsEyes: 'k only as eyes',
    blinkFrames: 'blink frames are an eyeless Klay or teammate for 120-160 ms',
    timingBand: 'timing bands',
    glyphsInPalette: 'every glyph is a PALETTE key',
    fitsCanvas: 'every frame fits its canvas',
    dashboardFacesLeft: 'dashboard scenes face left',
    creamHasEdge: 'cream props carry an edge',
    eyesInside: 'eyes never touch the silhouette edge',
  }
  for (const [rule, title] of Object.entries(titles)) {
    it(title, () => {
      for (const name of real) expect(checkers[rule](ANIMATIONS[name], name), `${name}: ${rule}`).toEqual([])
    })
  }
})
