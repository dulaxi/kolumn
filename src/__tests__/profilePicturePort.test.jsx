// TEMPORARY (deleted in Task 8): proves the ported drawings render exactly
// as the sandbox originals the owner approved.
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { __colours, __shortlist } from '../pages/sandbox/AvatarSymbolsSandbox'
import { PICTURE_COLOURS, colourByName } from '../components/ui/profilePicture/colours'
import { STYLE_IDS, styleById } from '../components/ui/profilePicture/styles'

const render = (Draw, n, colour) => renderToStaticMarkup(<svg><Draw n={n} colour={colour} /></svg>)

describe('profile picture port', () => {
  const rows = __shortlist().filter((r) => STYLE_IDS.includes(r.id) && r.id !== '15')
  it('covers every registered style but the Monogram (15, whose letter changed on purpose)', () => {
    expect(rows.map((r) => r.id).sort()).toEqual(STYLE_IDS.filter((id) => id !== '15').sort())
  })
  for (const row of rows) {
    it(`${row.id} renders identically`, () => {
      const ported = styleById(row.id)
      expect(!!row.spec.inset).toBe(ported.inset)
      for (let seed = 0; seed < 20; seed++) {
        for (const { name } of PICTURE_COLOURS) {
          const ref = __colours.find((c) => c.name === name)
          expect(render(ported.draw, seed, colourByName(name))).toBe(render(row.spec.draw, seed, ref))
        }
      }
    })
  }
})
