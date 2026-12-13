import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ColorSwatches from '../components/ui/ColorSwatches'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

const OPTIONS = [
  { value: 'a', color: 'var(--label-blue-text)', label: 'Blue', tooltip: 'Blue' },
  { value: 'b', color: 'var(--label-red-text)', label: 'Red' },
  { value: 'c', color: 'var(--ink)', label: 'Ink' },
]

describe('ColorSwatches (audit DS18: one swatch look)', () => {
  it('is a labelled group of 24px round toggle buttons', () => {
    render(<ColorSwatches ariaLabel="Colour" options={OPTIONS} value="b" onChange={() => {}} />)
    expect(screen.getByRole('group', { name: 'Colour' })).toBeTruthy()
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(3)
    for (const b of buttons) {
      expect(cls(b)).toEqual(expect.arrayContaining(['size-6', 'rounded-full']))
      expect(b.className).not.toMatch(/scale|lime/)
    }
  })

  it('the chosen swatch is aria-pressed with a 1px ink ring 2px out; the rest are not', () => {
    render(<ColorSwatches ariaLabel="Colour" options={OPTIONS} value="b" onChange={() => {}} />)
    const red = screen.getByRole('button', { name: 'Red' })
    expect(red).toHaveAttribute('aria-pressed', 'true')
    expect(cls(red)).toEqual(expect.arrayContaining(['outline-1', 'outline-offset-2', 'outline-[var(--ink)]']))
    const blue = screen.getByRole('button', { name: 'Blue' })
    expect(blue).toHaveAttribute('aria-pressed', 'false')
    expect(blue.className).not.toContain('outline-[var(--ink)]')
  })

  it('click and keyboard (Tab, Enter, Space) pick a colour', async () => {
    const onChange = vi.fn()
    render(<ColorSwatches ariaLabel="Colour" options={OPTIONS} value="a" onChange={onChange} />)
    await userEvent.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Blue' }))
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('b')
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
    await userEvent.click(screen.getByRole('button', { name: 'Ink' }))
    expect(onChange).toHaveBeenLastCalledWith('c')
  })

  it('paints each swatch with its option colour', () => {
    render(<ColorSwatches ariaLabel="Colour" options={OPTIONS} value={null} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Ink' }).style.backgroundColor).toBe('var(--ink)')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<ColorSwatches ariaLabel="Colour" options={OPTIONS} value="a" onChange={() => {}} />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
