/* eslint-disable react-refresh/only-export-components -- shared drawing helpers and the style registry, not a refreshed module */
import { Tint, blobPath } from './ink'
import { rng } from './random'
import { toneFill, toneOpacity } from './colours'
import { Marks } from './drawings/marks'
import { Scribble } from './drawings/scribble'
import { Pebble } from './drawings/pebble'
import { CutPaper } from './drawings/cut'
import { BigDab, Dabs } from './drawings/dabs'
import { Critter, CritterPebble } from './drawings/critter'
import { Sprig } from './drawings/sprig'

// The picture styles, in the owner's order. `id` is the sandbox shortlist
// number and is what gets stored, so it never changes. `draw` is a component
// taking { n, colour }; `inset` draws it at 80% inside the circle. Append new
// styles; never edit a drawing, which would redraw everyone who has it.

// 1d: Marks, riso print — a colour copy, slightly off.
const RisoMarks = ({ n, colour }) => (
  <>
    <g transform="translate(1.4 1.2)"><Tint color={colour.tone}><Marks n={n} /></Tint></g>
    <Marks n={n} />
  </>
)
// 2c: Scribble on a pebble.
const ScribbleOnPebble = ({ n, colour }) => (
  <>
    <path d={blobPath(rng(n + 55), 8.8, 1.5)} fill={toneFill(colour)} opacity={toneOpacity(colour)} />
    <g transform="translate(12 12) scale(0.78) translate(-12 -12)"><Scribble n={n} /></g>
  </>
)
// 2d: Scribble, two lines — colour and ink.
const TwoLines = ({ n, colour }) => (
  <>
    <Tint color={colour.tone}><Scribble n={n + 50} width={2.8} /></Tint>
    <Scribble n={n} width={1.8} />
  </>
)
const TwoInkDabs = ({ n, colour }) => <Dabs n={n} colour={colour} mode="mixed" />
const MixedDashes = ({ n, colour }) => <Dabs n={n} colour={colour} mode="dashmix" />
const BlushingCritter = ({ n, colour }) => <Critter n={n} colour={colour} cheeks />
const TwoToneSprig = (p) => <Sprig {...p} split />

export const PICTURE_STYLES = [
  { id: '1d', title: 'Marks · Riso print', draw: RisoMarks, inset: true },
  { id: '2c', title: 'Scribbles · On a pebble', draw: ScribbleOnPebble, inset: true },
  { id: '2d', title: 'Scribbles · Two lines', draw: TwoLines, inset: false },
  { id: '3a', title: 'Pebbles', draw: Pebble, inset: true },
  { id: '4a', title: 'Cut paper', draw: CutPaper, inset: false },
  { id: '5b', title: 'Dabs · Two inks', draw: TwoInkDabs, inset: true },
  { id: '5c', title: 'Dabs · Dashes', draw: MixedDashes, inset: true },
  { id: '5d', title: 'Dabs · One big dab and a dot', draw: BigDab, inset: false },
  { id: '7b', title: 'Critters · On a pebble', draw: CritterPebble, inset: true },
  { id: '7c', title: 'Critters · Blushing', draw: BlushingCritter, inset: true },
  { id: '8a', title: 'Sprigs', draw: TwoToneSprig, inset: true },
]

export const STYLE_IDS = PICTURE_STYLES.map((s) => s.id)
export const styleById = (id) => PICTURE_STYLES.find((s) => s.id === id)
