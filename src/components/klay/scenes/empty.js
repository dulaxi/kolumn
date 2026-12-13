import { BASE, LOOK_L, JUMP_AIR } from '../poses'
import { blink } from '../engine'
import { dip, leftCols, LOOK_R_IN } from './helpers'
import { mushroom } from './mushroom'

// empty — the three story empty states, all via EmptyState at px 3:
//   converse  — ChatListPage (also stop 1 of the Pro upsell tour, px 2)
//   blueprint — BuilderPage
//   duo       — WorkspacePage
//   folder    — ProjectsPage
//   pick      — BoardsPage, no board picked
// and one page badge on the same grammar:
//   sent      — ForgotPasswordPage, reset link sent (always on the light page)
// Bible Klay, default three-quarter-right facing, no arms: every "hand"
// action is body contact. Props are positioned layers and never use mauve;
// `k` appears only as the mushroom's eyes (eyes: true).

const F = (pose, x, ms, beat, layers) => ({ klay: { pose, x }, ms, beat, ...(layers && { layers }) })

// ---- converse --------------------------------------------------------------
// Klay speaks, a reply comes back. His line rises beside his head on his
// facing side (right), its tail pointing down at him; the reply answers from
// the other side (left), its tail pointing away, off-canvas, at whoever
// replied. He glances over to read it, then settles. Upsell band: acts by
// 300 ms, whole loop under 4.2 s. Fine-resolution props (bible §2).

// His line: cream on mist, charcoal "text" dashes typed in two beats.
const BUBBLE_1 = [
  '.SSSSSSSSSS.',
  'SCCCCCCCCCCS',
  'SCKKKKKKCCCS',
  'SCCCCCCCCCCS',
  'SCCCCCCCCCCS',
  'SCCCCCCCCCCS',
  '.SSSSSSSSSS.',
  '.SS.........',
  'S...........',
]
const BUBBLE_2 = [
  '.SSSSSSSSSS.',
  'SCCCCCCCCCCS',
  'SCKKKKKKCCCS',
  'SCCCCCCCCCCS',
  'SCKKKKCCCCCS',
  'SCCCCCCCCCCS',
  '.SSSSSSSSSS.',
  '.SS.........',
  'S...........',
]
export const BUBBLE = [BUBBLE_1, BUBBLE_2]

// The reply: cream on honey, so it reads as the other voice. Same grammar.
const REPLY_1 = [
  '.hhhhhhhhhh.',
  'hCCCCCCCCCCh',
  'hCKKKKKKKCCh',
  'hCCCCCCCCCCh',
  'hCCCCCCCCCCh',
  'hCCCCCCCCCCh',
  '.hhhhhhhhhh.',
  '.hh.........',
  'h...........',
]
const REPLY_2 = [
  '.hhhhhhhhhh.',
  'hCCCCCCCCCCh',
  'hCKKKKKKKCCh',
  'hCCCCCCCCCCh',
  'hCKKKKKCCCCh',
  'hCCCCCCCCCCh',
  '.hhhhhhhhhh.',
  '.hh.........',
  'h...........',
]
export const REPLY = [REPLY_1, REPLY_2]

// Canvas: 10 columns either side of Klay for the bubbles (he stays centred,
// so the upsell station anchor centres him too), 8 rows of headroom.
const CV = { w: 44, h: 36 }
const KX = 10
const MINE = (art, rise = 0) => ({ art, x: 32, y: 5 + rise })
const THEIRS = (art, rise = 0) => ({ art, x: 0, y: 1 + rise })

export const converse = {
  ...CV,
  frames: [
    F(BASE, KX, 300, 'hold'),
    F(dip(BASE), KX, 150, 'act'), // a breath in
    F(BASE, KX, 200, 'act', [MINE(BUBBLE_1, 2)]), // his line rises...
    F(BASE, KX, 600, 'hold', [MINE(BUBBLE_2)]), // ...and finishes
    F(BASE, KX, 400, 'hold', [MINE(BUBBLE_2)]), // waits
    F(BASE, KX, 200, 'act', [MINE(BUBBLE_2), THEIRS(REPLY_1, 2)]), // a reply rises
    F(LOOK_L, KX, 200, 'act', [MINE(BUBBLE_2), THEIRS(REPLY_2)]), // he glances over
    F(LOOK_L, KX, 900, 'hold', [MINE(BUBBLE_2), THEIRS(REPLY_2)]), // reads
    F(blink(LOOK_L), KX, 140, 'blink', [MINE(BUBBLE_2), THEIRS(REPLY_2)]),
    F(LOOK_L, KX, 500, 'hold', [MINE(BUBBLE_2), THEIRS(REPLY_2)]),
    F(BASE, KX, 400, 'hold', [MINE(BUBBLE_2), THEIRS(REPLY_2)]), // settles
  ],
}

// ---- blueprint -------------------------------------------------------------
// A plan unrolls into three columns. A rolled blueprint stands upright beside
// him; after a long still he bumps it with his body (lean in, no arms), it
// unrolls to the right in two steps, and the blank sheet resolves into three
// kanban columns. He looks it over, blinks, settles. Blueprint blue `u`
// sheet, pale `U` lines; fine-resolution props.

// sheet(n) — the sheet unrolled n columns wide with the roll at its leading
// (right) edge. The roll is a 4-wide blue rod with a pale highlight inset
// from its ends, so it reads as one solid cylinder, not two lines.
const SHEET_H = 16
const ROLL = (y) => (y === 0 || y === SHEET_H - 1 ? 'uuuu' : 'uUuu')
const sheet = (n, body = () => 'u'.repeat(n)) =>
  Array.from({ length: SHEET_H }, (_, y) => body(y) + ROLL(y))

// COLUMNS — the resolved plan: three columns, each a pale header bar over
// stacked pale cards (3, 2, 1), on the blue sheet, roll still at the right.
const COL_ROWS = [
  'uuuuuuuuuuuuuuuuuuu',
  'uUUUUUuUUUUUuUUUUUu', // headers
  'uuuuuuuuuuuuuuuuuuu',
  'uUUUUUuUUUUUuUUUUUu',
  'uUUUUUuUUUUUuUUUUUu',
  'uuuuuuuuuuuuuuuuuuu',
  'uUUUUUuUUUUUuuuuuuu',
  'uUUUUUuUUUUUuuuuuuu',
  'uuuuuuuuuuuuuuuuuuu',
  'uUUUUUuuuuuuuuuuuuu',
  'uUUUUUuuuuuuuuuuuuu',
  'uuuuuuuuuuuuuuuuuuu',
  'uuuuuuuuuuuuuuuuuuu',
  'uuuuuuuuuuuuuuuuuuu',
  'uuuuuuuuuuuuuuuuuuu',
  'uuuuuuuuuuuuuuuuuuu',
]
const W_FULL = COL_ROWS[0].length
export const COLUMNS = sheet(W_FULL, (y) => COL_ROWS[y])
// HEADERS — the in-between: the column headers drawn first.
const HEADERS = sheet(W_FULL, (y) => (y === 1 ? COL_ROWS[1] : 'u'.repeat(W_FULL)))

const BP = { w: 26 + W_FULL + 4, h: 28 }
const SX = 26 // sheet's left edge; Klay leans from x 0 to 2 to touch it
const ON = (art) => [{ art, x: SX, y: BP.h - SHEET_H }]

export const blueprint = {
  ...BP,
  frames: [
    F(BASE, 0, 1400, 'hold', ON(sheet(0))),
    F(blink(BASE), 0, 140, 'blink', ON(sheet(0))),
    F(BASE, 0, 900, 'hold', ON(sheet(0))),
    F(BASE, 2, 200, 'act', ON(sheet(0))), // bump: body to the roll
    F(BASE, 0, 200, 'act', ON(sheet(8))), // it rolls out...
    F(BASE, 0, 200, 'act', ON(HEADERS)), // ...flat, headers first
    F(LOOK_R_IN, 0, 200, 'act', ON(COLUMNS)), // three columns
    F(LOOK_R_IN, 0, 1300, 'hold', ON(COLUMNS)), // looks it over
    F(blink(LOOK_R_IN), 0, 140, 'blink', ON(COLUMNS)),
    F(LOOK_R_IN, 0, 700, 'hold', ON(COLUMNS)),
    F(BASE, 0, 800, 'hold', ON(COLUMNS)),
  ],
}

// ---- duo -------------------------------------------------------------------
// A mushroom teammate arrives beside him. Owner-chosen design: copper cap
// with cream spots, cream stem with a 1-px mist edge (so it reads on the
// cream page), two ink eyes on the stem, two stubby cream feet. Authored on
// the same 2×2 logical grid as Klay (10×8 → 20×16), then edged.
//
// It walks in from the right (sliding in from the canvas edge, cropped, not
// popping in), stops facing him; Klay glances over and dips a small nod.
// They stand together through the long hold (each blinks once, apart), then
// it turns and steps back out, and Klay watches it go. Arrival and exit both
// happen each loop, so the seam is "Klay alone" on both sides — no pop.

// The mushroom itself (doubling + mist edge) is shared with `tier-team`:
// ./mushroom.
// 10×8 logical (20×16 fine): a 6-wide stem under the cap, so the eyes sit
// one cell in from the edge like Klay's and can shift a cell to look.
const CAP = ['...cccc...', '.cccCcccc.', 'ccccccCccc', 'cccccccccc']
const STEM = (eyes, feet = '..CC..CC..') => ['..CCCCCC..', eyes, '..CCCCCC..', feet]

export const MUSH = mushroom(CAP, STEM('..CkCkCC..')) // faces left, at Klay
const MUSH_STEP = mushroom(CAP, STEM('..CkCkCC..', '......CC..')) // front foot up
const MUSH_BLINK = mushroom(CAP, STEM('..CCCCCC..')) // its own blink (Ruling 7)
const MUSH_AWAY = mushroom(CAP, STEM('..CCkCkC..')) // turned, eyes right
const MUSH_AWAY_STEP = mushroom(CAP, STEM('..CCkCkC..', '..CC......'))

const DUO = { w: 46, h: 28 }
export const MUSH_X = 26
// peek(art, shown) — the mushroom with only its left `shown` columns on canvas.
const peek = (art, shown) => ({ art: leftCols(art, shown), x: DUO.w - shown, y: DUO.h - art.length, eyes: true })
const at = (art) => ({ art, x: MUSH_X, y: DUO.h - art.length, eyes: true })

export const duo = {
  ...DUO,
  frames: [
    F(BASE, 0, 1000, 'hold'),
    F(BASE, 0, 200, 'act', [peek(MUSH_STEP, 8)]), // in from the right
    F(BASE, 0, 200, 'act', [peek(MUSH, 14)]),
    F(LOOK_R_IN, 0, 200, 'act', [at(MUSH)]), // arrives; Klay glances over
    F(dip(LOOK_R_IN), 0, 200, 'act', [at(MUSH)]), // a small nod
    F(LOOK_R_IN, 0, 1000, 'hold', [at(MUSH)]),
    F(BASE, 0, 900, 'hold', [at(MUSH)]), // together
    F(blink(BASE), 0, 140, 'blink', [at(MUSH)]),
    F(BASE, 0, 700, 'hold', [at(MUSH)]),
    F(BASE, 0, 140, 'blink', [at(MUSH_BLINK)]), // its blink, on its own beat
    F(BASE, 0, 900, 'hold', [at(MUSH)]),
    F(BASE, 0, 200, 'act', [at(MUSH_AWAY)]), // turns to go
    F(LOOK_R_IN, 0, 200, 'act', [peek(MUSH_AWAY_STEP, 14)]), // steps out; he watches
    F(LOOK_R_IN, 0, 200, 'act', [peek(MUSH_AWAY, 8)]),
    F(LOOK_R_IN, 0, 600, 'hold'),
  ],
}

// ---- folder ----------------------------------------------------------------
// A project fills up. A folder stands beside him (copper inside, honey front).
// He bumps it and a small board pops up out of it; he looks it over. He
// bumps again and nothing comes (fake-out, bible §7) — he peers, winds up
// with a dip, bumps once more, and a chat bubble pops up beside the board.
// Boards and chats, one folder: what a project is. Fine-resolution props.

// The folder: a back panel with its tab (copper, charcoal edge) and a front
// panel drawn over whatever sits inside it (honey, copper edge).
const FOLDER_BACK = [
  '.KKKKKKKK.............',
  'KccccccccK............',
  'KcccccccccKKKKKKKKKKKK',
  ...Array(12).fill('KccccccccccccccccccccK'),
  'KKKKKKKKKKKKKKKKKKKKKK',
]
const FOLDER_FRONT = [
  'cccccccccccccccccccccc',
  ...Array(5).fill('chhhhhhhhhhhhhhhhhhhhc'),
  'cccccccccccccccccccccc',
]
// A small board (three columns of cards) and a small chat bubble, cream on mist.
export const MINI_BOARD = [
  'SSSSSSSSSS',
  'SCCCCCCCCS',
  'SCKKCKKCKS',
  'SCCCCCCCCS',
  'SCKKCKKCCS',
  'SCCCCCCCCS',
  'SCKKCCCCCS',
  'SCCCCCCCCS',
  'SSSSSSSSSS',
]
export const MINI_CHAT = [
  '.SSSSSSS.',
  'SCCCCCCCS',
  'SCKKKKCCS',
  'SCCCCCCCS',
  'SCKKKCCCS',
  'SCCCCCCCS',
  '.SSSSSSS.',
  '.SS......',
  'S........',
]

const FD = { w: 48, h: 28 }
const FX = 26 // folder's left edge; Klay leans from x 0 to 2 to touch it
const back = { art: FOLDER_BACK, x: FX, y: FD.h - FOLDER_BACK.length }
const front = { art: FOLDER_FRONT, x: FX, y: FD.h - FOLDER_FRONT.length }
const board = (y) => ({ art: MINI_BOARD, x: FX + 2, y })
const chat = (y) => ({ art: MINI_CHAT, x: FX + 12, y })
// inside(...items) — the folder with these items standing in it, front drawn last.
const inside = (...items) => [back, ...items, front]
const BOARD_PEEK = board(17)
const BOARD_UP = board(12)
const CHAT_PEEK = chat(15)
const CHAT_UP = chat(8)

export const folder = {
  ...FD,
  frames: [
    F(BASE, 0, 1300, 'hold', inside()),
    F(BASE, 2, 200, 'act', inside()), // bump: body to the folder
    F(BASE, 0, 200, 'act', inside(BOARD_PEEK)), // a board peeks out...
    F(LOOK_R_IN, 0, 200, 'act', inside(BOARD_UP)), // ...and pops up
    F(LOOK_R_IN, 0, 900, 'hold', inside(BOARD_UP)), // looks it over
    F(blink(LOOK_R_IN), 0, 140, 'blink', inside(BOARD_UP)),
    F(BASE, 0, 600, 'hold', inside(BOARD_UP)),
    F(BASE, 2, 200, 'act', inside(BOARD_UP)), // bumps again...
    F(BASE, 0, 200, 'act', inside(BOARD_UP)), // ...nothing (fake-out)
    F(LOOK_R_IN, 0, 500, 'hold', inside(BOARD_UP)), // peers
    F(dip(BASE), 0, 200, 'act', inside(BOARD_UP)), // winds up
    F(BASE, 2, 200, 'act', inside(BOARD_UP)), // bump
    F(BASE, 0, 200, 'act', inside(BOARD_UP, CHAT_PEEK)), // a chat peeks out...
    F(LOOK_R_IN, 0, 1500, 'hold', inside(BOARD_UP, CHAT_UP)), // ...up beside it
    F(BASE, 0, 800, 'hold', inside(BOARD_UP, CHAT_UP)),
  ],
}

// ---- pick ------------------------------------------------------------------
// "Your boards are over there." He faces left, toward the sidebar where the
// boards are (facing: 'left'), glances over, crouches and hops one step
// toward it, then waits there, looking. Before the loop comes round he
// shuffles back, so the seam is the same Klay in the same place. No props.
const FL = (pose, x, ms, beat) => ({ klay: { pose, x, facing: 'left' }, ms, beat })
const PK = { w: 28, h: 28 }

export const pick = {
  ...PK,
  frames: [
    FL(BASE, 4, 1200, 'hold'),
    FL(blink(BASE), 4, 140, 'blink'),
    FL(BASE, 4, 600, 'hold'),
    FL(LOOK_R_IN, 4, 200, 'act'), // glances toward the sidebar
    FL(LOOK_R_IN, 4, 700, 'hold'),
    FL(dip(LOOK_R_IN), 4, 150, 'act'), // crouch
    FL(JUMP_AIR, 2, 150, 'act'), // hop toward it
    FL(dip(LOOK_R_IN), 0, 150, 'act'), // lands a step closer
    FL(LOOK_R_IN, 0, 1400, 'hold'), // waits, looking over
    FL(blink(LOOK_R_IN), 0, 140, 'blink'),
    FL(LOOK_R_IN, 0, 800, 'hold'),
    FL(BASE, 2, 200, 'act'), // shuffles back...
    FL(BASE, 4, 200, 'act'), // ...to where he started
  ],
}

// ---- sent ------------------------------------------------------------------
// "It's on its way." A sealed envelope stands beside him (cream, mist edge,
// charcoal flap lines meeting at a honey seal). He winds up, bumps it, and
// it slides off the right edge; he watches it go. A honey tick appears where
// it stood. Later a fresh envelope slides in from the right, so the loop
// seam is "Klay with an envelope" on both sides. Fine-resolution props.
export const ENVELOPE = [
  'SSSSSSSSSSSSSSSS',
  'SKCCCCCCCCCCCCKS',
  'SCKCCCCCCCCCCKCS',
  'SCCKCCCCCCCCKCCS',
  'SCCCKCCCCCCKCCCS',
  'SCCCCKKhhKKCCCCS',
  'SCCCCCChhCCCCCCS',
  'SCCCCCCCCCCCCCCS',
  'SCCCCCCCCCCCCCCS',
  'SSSSSSSSSSSSSSSS',
]
// The tick: a 2-px honey stroke with a copper underside, so it reads on the
// cream page (honey alone washes out there, like lime in tick-sweep).
export const SENT_TICK = [
  '.........hh',
  '........hh.',
  '.......hh..',
  'hh....hh...',
  '.hh..hh....',
  '..hhhh.....',
  '...hh......',
].map((r, y, rows) => [...r].map((c, x) => (c === '.' && rows[y - 1]?.[x] === 'h' ? 'c' : c)).join(''))

const SN = { w: 48, h: 28 }
const EX = 26 // envelope's resting left edge; Klay bumps from x 0 to 2
const EY = SN.h - ENVELOPE.length
// env(x) — the envelope with its left edge at x, cropped at the canvas edge.
const env = (x) => [{ art: leftCols(ENVELOPE, Math.min(ENVELOPE[0].length, SN.w - x)), x, y: EY }]
// arriving(n) — a fresh envelope with its left n columns on canvas.
const arriving = (n) => [{ art: leftCols(ENVELOPE, n), x: SN.w - n, y: EY }]
const TICKED = [{ art: SENT_TICK, x: EX + 3, y: 11 }]

export const sent = {
  ...SN,
  frames: [
    F(BASE, 0, 1100, 'hold', env(EX)),
    F(blink(BASE), 0, 140, 'blink', env(EX)),
    F(BASE, 0, 700, 'hold', env(EX)),
    F(dip(BASE), 0, 150, 'act', env(EX)), // winds up
    F(BASE, 2, 200, 'act', env(EX)), // bump: body to the envelope
    F(BASE, 0, 150, 'act', env(34)), // it slides...
    F(LOOK_R_IN, 0, 150, 'act', env(42)), // ...off; he watches
    F(LOOK_R_IN, 0, 500, 'hold'), // gone
    F(LOOK_R_IN, 0, 200, 'act', TICKED), // a tick where it stood
    F(LOOK_R_IN, 0, 900, 'hold', TICKED),
    F(blink(LOOK_R_IN), 0, 140, 'blink', TICKED),
    F(BASE, 0, 800, 'hold', TICKED),
    F(BASE, 0, 200, 'act', arriving(6)), // a fresh one slides in...
    F(BASE, 0, 200, 'act', arriving(14)),
    F(BASE, 0, 500, 'hold', env(EX)), // ...and stands ready
  ],
}
