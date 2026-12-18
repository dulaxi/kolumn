// The picture styles are frozen: a drawing's markup for a given seed must
// never change, or everyone who has that style is redrawn.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { PICTURE_COLOURS, colourByName, isSand } from '../components/ui/profilePicture/colours'
import { STYLE_IDS, styleById } from '../components/ui/profilePicture/styles'

const EXPECTED_IDS = ['1d', '2c', '2d', '3a', '4a', '5b', '5c', '5d', '7b', '7c', '8a', '9', '11', '12', '15', '16', '19', '20', '23', '24', '25', '28', '29', '30', '32', '34', '36', '38', '43', '48', '49', '52', '54']
// Styles whose second colour is not guaranteed on every seed (the owner kept them one-colour).
const ONE_COLOUR_OK = ['23', '49']
// Known (style, seed) pairs whose frozen drawing uses no second colour, for
// every colour. The drawings are frozen, so these are recorded, not fixed.
// The test asserts both ways: listed pairs must stay one-colour (so the list
// stays exact) and every other pair must use the colour.
const KNOWN_ONE_COLOUR = {
  '5b': [0, 10],
  '5c': [0, 10],
  '24': [13, 16],
  '29': [2, 12, 13, 14, 15],
  '43': [8, 9, 13, 17],
}

const render = (id, n, colour) => {
  const Draw = styleById(id).draw
  return renderToStaticMarkup(<svg><Draw n={n} colour={colour} /></svg>)
}

// useId's ids ("_R_0_", "_R_0_b") are React's to change: rename every id the
// markup defines to id0, id1 … in order of appearance, references included,
// so a React upgrade can't fail the freeze without a redraw. Ids defined
// elsewhere (the page-wide #ink-* filters) are part of the drawing and stay.
function normaliseIds(html) {
  const defined = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))
  const names = new Map()
  return html.replace(/(\bid="|url\(#|href="#)([^")]+)/g, (whole, prefix, id) => {
    if (!defined.has(id)) return whole
    if (!names.has(id)) names.set(id, `id${names.size}`)
    return prefix + names.get(id)
  })
}

const frozen = (id, n, colour) => normaliseIds(render(id, n, colour))

const SEEDS = 50
// Every seed branch and every colour (Sand's lighter tones included), as one digest.
const digest = (id) => {
  const hash = createHash('sha1')
  for (let seed = 0; seed < SEEDS; seed++) {
    for (const colour of PICTURE_COLOURS) hash.update(`${seed}/${colour.name}:${frozen(id, seed, colour)}\n`)
  }
  return hash.digest('hex')
}

describe('profile picture styles, frozen', () => {
  it('registers the 33 styles in the owner order', () => {
    expect(STYLE_IDS).toEqual(EXPECTED_IDS)
  })

  it('the frozen colours are the 7, in order', () => {
    expect(PICTURE_COLOURS.map((c) => c.name)).toEqual(['Lime', 'Mauve', 'Copper', 'Honey', 'Mint', 'Blue', 'Sand'])
  })

  it('normalises useId ids and their references, and leaves other ids alone', () => {
    const html = '<clipPath id="_R_0_t"></clipPath><clipPath id="_R_0_b"></clipPath>'
      + '<g clip-path="url(#_R_0_b)" filter="url(#ink-felt)"><use href="#_R_0_t"></use></g>'
    expect(normaliseIds(html)).toBe(
      '<clipPath id="id0"></clipPath><clipPath id="id1"></clipPath>'
      + '<g clip-path="url(#id1)" filter="url(#ink-felt)"><use href="#id0"></use></g>',
    )
  })

  for (const id of EXPECTED_IDS) {
    it(`${id} draws seed 7 in Honey as it was frozen`, () => {
      expect(styleById(id)).toBeDefined()
      expect(frozen(id, 7, colourByName('Honey'))).toMatchSnapshot()
    })
  }

  for (const id of EXPECTED_IDS) {
    it(`${id} draws seeds 0-${SEEDS - 1} in every colour as it was frozen`, () => {
      expect(digest(id)).toMatchSnapshot()
    })
  }

  it('every style but 23 and 49 uses its second colour, on every seed and colour', () => {
    const missing = []
    for (const id of EXPECTED_IDS.filter((i) => !ONE_COLOUR_OK.includes(i))) {
      for (const colour of PICTURE_COLOURS.filter((c) => !isSand(c))) {
        for (let seed = 0; seed < 20; seed++) {
          const uses = render(id, seed, colour).includes(colour.tone)
          const known = KNOWN_ONE_COLOUR[id]?.includes(seed)
          if (uses === !!known) missing.push(`${id}@${seed}/${colour.name}`)
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('Monogram draws A-Z by seed', () => {
    const letter = (n) => render('15', n, colourByName('Honey')).match(/>([A-Z])<\/text>/)?.[1]
    expect(letter(18)).toBe('S')
    expect(letter(0)).toBe('A')
    expect(letter(26)).toBe('A')
  })
})
