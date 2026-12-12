import { describe, it, expect } from 'vitest'
import { applyEdit, insertEntity, deleteBackward } from '../lib/composerEntities'

const card = { start: 5, end: 15, kind: 'card', id: 'c1', label: 'Try labels' }
const TEXT = 'Move Try labels now'

describe('applyEdit', () => {
  it('keeps a token when typing after it', () => {
    expect(applyEdit(TEXT, TEXT + '!', [card])).toEqual([card])
  })

  it('keeps a token when typing right at its end', () => {
    expect(applyEdit(TEXT, 'Move Try labelsx now', [card])).toEqual([card])
  })

  it('shifts a token when typing before it', () => {
    expect(applyEdit(TEXT, 'Please Move Try labels now', [card])).toEqual([{ ...card, start: 12, end: 22 }])
  })

  it('shifts left when deleting before it', () => {
    expect(applyEdit(TEXT, 'ove Try labels now', [card])).toEqual([{ ...card, start: 4, end: 14 }])
  })

  it('drops a token typed or deleted inside', () => {
    expect(applyEdit(TEXT, 'Move Try xlabels now', [card])).toEqual([])
    expect(applyEdit(TEXT, 'Move Try labls now', [card])).toEqual([])
  })

  it('drops a token pasted over', () => {
    expect(applyEdit(TEXT, 'Move pasted now', [card])).toEqual([])
  })

  it('drops everything on select-all + delete', () => {
    expect(applyEdit(TEXT, '', [card])).toEqual([])
  })

  it('keeps other tokens when one is dropped', () => {
    const cmd = { start: 0, end: 5, kind: 'command', id: '/x', label: '/sort' }
    const c = { ...card, start: 6, end: 16 }
    expect(applyEdit('/sort Try labels', '/sort Try lables', [cmd, c])).toEqual([cmd])
  })
})

describe('insertEntity', () => {
  it('replaces the @query range with the label and a space', () => {
    const out = insertEntity('Move @try', [], { start: 5, end: 9 }, { kind: 'card', id: 'c1', label: 'Try labels' })
    expect(out.text).toBe('Move Try labels ')
    expect(out.entities).toEqual([{ start: 5, end: 15, kind: 'card', id: 'c1', label: 'Try labels' }])
    expect(out.caret).toBe(16)
  })

  it('shifts later tokens and keeps earlier ones', () => {
    const cmd = { start: 0, end: 5, kind: 'command', id: '/sort', label: '/sort' }
    const later = { start: 14, end: 17, kind: 'person', id: 'p', label: 'Ana' }
    const out = insertEntity('/sort @t then Ana', [cmd, later], { start: 6, end: 8 }, { kind: 'card', id: 'c1', label: 'Try labels' })
    expect(out.text).toBe('/sort Try labels  then Ana')
    expect(out.entities.map((e) => [e.kind, e.start, e.end])).toEqual([
      ['command', 0, 5], ['card', 6, 16], ['person', 23, 26],
    ])
  })
})

describe('deleteBackward', () => {
  it('removes the whole token and its space, caret at its start', () => {
    const { text, entities, caret } = insertEntity('Move @try', [], { start: 5, end: 9 }, { kind: 'card', id: 'c1', label: 'Try labels' })
    expect(deleteBackward(text, entities, caret)).toEqual({ text: 'Move ', entities: [], caret: 5 })
  })

  it('removes the token when the caret sits right at its end', () => {
    expect(deleteBackward('Move Try labels', [card], 15)).toEqual({ text: 'Move ', entities: [], caret: 5 })
  })

  it('shifts later tokens', () => {
    const later = { start: 16, end: 19, kind: 'person', id: 'p', label: 'Ana' }
    const out = deleteBackward('Move Try labels Ana', [card, later], 15)
    expect(out.text).toBe('Move Ana')
    expect(out.entities).toEqual([{ ...later, start: 5, end: 8 }])
  })

  it('returns null elsewhere', () => {
    expect(deleteBackward(TEXT, [card], 10)).toBeNull()
    expect(deleteBackward(TEXT, [card], 3)).toBeNull()
    expect(deleteBackward(TEXT, [], 15)).toBeNull()
  })
})
