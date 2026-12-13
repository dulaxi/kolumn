import { describe, test, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { focusAfterRemove, nextFocusTarget } from '../utils/focusAfterRemove'
import CardChecklist from '../components/board/cardDetail/CardChecklist'

// Audit A22: an inline delete unmounts the focused button; focus goes to
// the same control on the next row (else previous, else a fallback), never
// to <body>.
const rows = (n) => {
  document.body.innerHTML = `<ul>${Array.from({ length: n }, (_, i) =>
    `<li data-row><span>Row ${i}</span><button data-row-remove id="rm${i}">x</button></li>`).join('')}</ul><button id="fb">fallback</button>`
  return (i) => document.getElementById(`rm${i}`)
}

describe('focusAfterRemove', () => {
  test('next row, then previous row, then the fallback', () => {
    const rm = rows(3)
    rm(1).focus(); focusAfterRemove(rm(1)); expect(rm(2)).toHaveFocus()
    rm(2).focus(); focusAfterRemove(rm(2)); expect(rm(1)).toHaveFocus()
    const one = rows(1)
    one(0).focus()
    focusAfterRemove(one(0), { fallback: () => document.getElementById('fb') })
    expect(document.getElementById('fb')).toHaveFocus()
  })

  test('does nothing when the row does not hold focus (a pointer delete that focused nothing)', () => {
    const rm = rows(2)
    document.body.focus()
    expect(nextFocusTarget(rm(0))).toBeNull()
    focusAfterRemove(rm(0))
    expect(document.body).toHaveFocus()
  })
})

describe('checklist delete keeps keyboard focus', () => {
  function Harness() {
    const [list, setList] = useState([
      { id: 'a', text: 'One', done: false },
      { id: 'b', text: 'Two', done: false },
    ])
    return <CardChecklist checklist={list} setChecklist={setList} scheduleSave={vi.fn()} />
  }

  test('Enter on an item\'s remove focuses the next item\'s remove', async () => {
    render(<Harness />)
    const [first, second] = screen.getAllByRole('button', { name: 'Remove item' })
    first.focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getAllByRole('button', { name: 'Remove item' })).toHaveLength(1)
    expect(second).toHaveFocus()
  })
})

describe('rows keyed by index', () => {
  function Harness() {
    // No ids: CardChecklist keys these by text + index, so every row after
    // the removed one remounts.
    const [list, setList] = useState([
      { text: 'One', done: false },
      { text: 'Two', done: false },
      { text: 'Three', done: false },
    ])
    return <CardChecklist checklist={list} setChecklist={setList} scheduleSave={vi.fn()} />
  }

  test('focus is re-found on the row now in the removed one\'s place', async () => {
    const { act } = await import('@testing-library/react')
    render(<Harness />)
    screen.getAllByRole('button', { name: 'Remove item' })[0].focus()
    await userEvent.keyboard('{Enter}')
    await act(() => new Promise((r) => requestAnimationFrame(r)))
    const now = screen.getAllByRole('button', { name: 'Remove item' })
    expect(now).toHaveLength(2)
    expect(now[0]).toHaveFocus()
  })
})
