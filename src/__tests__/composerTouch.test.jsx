import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react'
import { useState } from 'react'
import ComposerChips from '../components/board/composer/ComposerChips'
import SlashPanel from '../components/board/composer/SlashPanel'
import BarTrailing from '../components/board/composer/BarTrailing'

// A viewport: `wide` is ≥640px, `coarse` a finger. A touch phone is both
// coarse and narrow, as TOUCH_PHONE_QUERY reads it.
const realMatchMedia = window.matchMedia
const setMedia = ({ wide = false, coarse = false }) => {
  window.matchMedia = vi.fn().mockImplementation((query) => {
    let matches = false
    if (query.includes('pointer: coarse') && query.includes('max-width: 639px')) matches = coarse && !wide
    else if (query.includes('pointer: coarse')) matches = coarse
    else if (query.includes('min-width: 640px')) matches = wide
    else if (query.includes('min-width: 701px')) matches = wide
    return { matches, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }
  })
}

afterEach(() => {
  cleanup()
  window.matchMedia = realMatchMedia
  vi.useRealTimers()
})

const CARDS = [
  { id: 'a', title: 'Write brief' },
  { id: 'b', title: 'Book venue' },
  { id: 'c', title: 'Send invites' },
]

function Chips({ initial = CARDS }) {
  const [cards, setCards] = useState(initial)
  return <ComposerChips cards={cards} files={[]} onRemoveCard={(id) => setCards((cs) => cs.filter((c) => c.id !== id))} onRemoveFile={() => {}} />
}

describe('context chips on phones', () => {
  it('three cards at phone width: the first chip and a "+2" chip, on one line', () => {
    setMedia({ wide: false })
    render(<Chips />)
    expect(screen.getByText('Write brief')).toBeInTheDocument()
    expect(screen.queryByText('Book venue')).toBeNull()
    const more = screen.getByRole('button', { name: '2 more cards' })
    expect(more).toHaveTextContent('+2')
    expect(document.querySelector('[data-composer-chips]').className).toMatch(/flex-nowrap/)
  })

  it('"+2" lists the other two; removing one updates the count', () => {
    setMedia({ wide: false })
    render(<Chips />)
    fireEvent.click(screen.getByRole('button', { name: '2 more cards' }))
    const menu = screen.getByRole('menu')
    expect(within(menu).getByText('Book venue')).toBeInTheDocument()
    expect(within(menu).getByText('Send invites')).toBeInTheDocument()
    expect(within(menu).queryByText('Write brief')).toBeNull()
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Remove Book venue' }))
    expect(screen.getByRole('button', { name: '1 more card' })).toHaveTextContent('+1')
  })

  it('removing the last overflow card closes the menu and focuses the field', () => {
    setMedia({ wide: false })
    function WithField() {
      const [cards, setCards] = useState(CARDS.slice(0, 2))
      return (
        <>
          <ComposerChips cards={cards} files={[]} onRemoveCard={(id) => setCards((cs) => cs.filter((c) => c.id !== id))} onRemoveFile={() => {}} onFocusField={() => document.getElementById('field').focus()} />
          <textarea id="field" aria-label="Field" />
        </>
      )
    }
    render(<WithField />)
    fireEvent.click(screen.getByRole('button', { name: '1 more card' }))
    const row = within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Remove Book venue' })
    row.focus()
    fireEvent.click(row)
    expect(screen.queryByRole('button', { name: /more card/ })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Field' }))
  })

  it('desktop width shows every chip and no "+N"', () => {
    setMedia({ wide: true })
    render(<Chips />)
    for (const c of CARDS) expect(screen.getByText(c.title)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /more card/ })).toBeNull()
  })
})

const ITEMS = [{ cmd: '/sort', label: 'Sort cards', icon: 'sort', hint: 'Order a column' }]
const footer = () => screen.queryByText(/Tab to fill in/)

describe('slash list footer', () => {
  it('shows its keyboard hints with a mouse', () => {
    setMedia({ wide: true })
    render(<SlashPanel items={ITEMS} active={0} onPick={() => {}} onHover={() => {}} />)
    expect(footer()).toBeInTheDocument()
  })

  it('drops them on a touch screen', () => {
    setMedia({ wide: false, coarse: true })
    render(<SlashPanel items={ITEMS} active={0} onPick={() => {}} onHover={() => {}} />)
    expect(footer()).toBeNull()
  })
})

describe('composer icon-button tooltips', () => {
  const hover = async (name) => {
    vi.useFakeTimers()
    fireEvent.mouseEnter(screen.getByRole('button', { name }))
    await act(async () => { vi.advanceTimersByTime(400) })
  }

  it('Send names itself in a tooltip on hover', async () => {
    setMedia({ wide: true })
    render(<BarTrailing onSubmit={() => {}} onStop={() => {}} />)
    await hover('Send')
    expect(screen.getByRole('tooltip')).toHaveTextContent('Send')
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-label', 'Send')
  })

  it('Stop names itself in a tooltip on hover', async () => {
    setMedia({ wide: true })
    render(<BarTrailing running onSubmit={() => {}} onStop={() => {}} />)
    await hover('Stop')
    expect(screen.getByRole('tooltip')).toHaveTextContent('Stop')
  })

  it('no tooltip from a tap', async () => {
    setMedia({ wide: false, coarse: true })
    render(<BarTrailing onSubmit={() => {}} onStop={() => {}} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Send' }), { pointerType: 'touch' })
    await hover('Send')
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})
