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
import { Constellation } from './drawings/constellation'
import { Stitches } from './drawings/stitches'
import { Contours } from './drawings/contours'
import { Monogram } from './drawings/monogram'
import { Origami } from './drawings/origami'
import { Linocut } from './drawings/linocut'
import { Waveform } from './drawings/waveform'
import { Kaleidoscope } from './drawings/kaleidoscope'
import { CrossStitch } from './drawings/crossStitch'
import { Cairn } from './drawings/cairn'
import { Sticker } from './drawings/sticker'
import { Tally } from './drawings/tally'
import { Bubbles } from './drawings/bubbles'
import { Blocks } from './drawings/blocks'
import { Planet } from './drawings/planet'
import { Watercolour } from './drawings/watercolour'
import { Venn } from './drawings/venn'
import { Honeycomb } from './drawings/honeycomb'
import { LongShadow } from './drawings/longShadow'
import { Dice } from './drawings/dice'
import { Nautilus } from './drawings/nautilus'
import { Abacus } from './drawings/abacus'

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
// The owner's picked two-colour versions (9, 11, 19, 32).
const TintedConstellation = (p) => <Constellation {...p} tinted />
const TintedStitches = (p) => <Stitches {...p} tinted />
const TintedLinocut = (p) => <Linocut {...p} tinted />
const TintedBlocks = (p) => <Blocks {...p} tinted />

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
  { id: '9', title: 'Constellations', draw: TintedConstellation, inset: false },
  { id: '11', title: 'Stitches', draw: TintedStitches, inset: true },
  { id: '12', title: 'Contours', draw: Contours, inset: false },
  { id: '15', title: 'Monogram', draw: Monogram, inset: true },
  { id: '16', title: 'Origami', draw: Origami, inset: true },
  { id: '19', title: 'Linocut', draw: TintedLinocut, inset: true },
  { id: '20', title: 'Waveform', draw: Waveform, inset: true },
  { id: '23', title: 'Kaleidoscope', draw: Kaleidoscope, inset: true },
  { id: '24', title: 'Cross-stitch', draw: CrossStitch, inset: true },
  { id: '25', title: 'Cairn', draw: Cairn, inset: true },
  { id: '28', title: 'Sticker', draw: Sticker, inset: true },
  { id: '29', title: 'Tally', draw: Tally, inset: true },
  { id: '30', title: 'Bubbles', draw: Bubbles, inset: false },
  { id: '32', title: 'Blocks', draw: TintedBlocks, inset: false },
  { id: '34', title: 'Planets', draw: Planet, inset: true },
  { id: '36', title: 'Watercolour', draw: Watercolour, inset: false },
  { id: '38', title: 'Venn', draw: Venn, inset: true },
  { id: '43', title: 'Honeycomb', draw: Honeycomb, inset: false },
  { id: '48', title: 'Long shadow', draw: LongShadow, inset: false },
  { id: '49', title: 'Dice', draw: Dice, inset: true },
  { id: '52', title: 'Nautilus', draw: Nautilus, inset: true },
  { id: '54', title: 'Abacus', draw: Abacus, inset: true },
]

export const STYLE_IDS = PICTURE_STYLES.map((s) => s.id)
export const styleById = (id) => PICTURE_STYLES.find((s) => s.id === id)
