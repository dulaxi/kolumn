import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Select from '../components/ui/Select'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
]

function Harness({ initial = 'a', onValueChange = () => {}, ...props }) {
  const [value, setValue] = useState(initial)
  return (
    <Select
      aria-label="Pick"
      value={value}
      onValueChange={(v) => { setValue(v); onValueChange(v) }}
      options={OPTIONS}
      {...props}
    />
  )
}

const trigger = () => screen.getByRole('combobox', { name: 'Pick' })
const key = (k) => fireEvent.keyDown(trigger(), { key: k })

describe('Select', () => {
  it('trigger looks like Input filled: 28px, --fill-field, 8px, 14px, caret', () => {
    render(<Harness />)
    const t = trigger()
    for (const k of ['h-control', 'bg-[var(--fill-field)]', 'rounded-lg', 'text-body']) expect(cls(t)).toContain(k)
    expect(t).toHaveTextContent('Alpha')
    expect(t.querySelector('svg')).not.toBeNull()
    expect(t).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the placeholder when nothing is chosen', () => {
    render(<Harness initial={null} placeholder="Choose…" />)
    expect(trigger()).toHaveTextContent('Choose…')
  })

  it('click opens a listbox with the current option selected', async () => {
    render(<Harness initial="b" />)
    await userEvent.click(trigger())
    expect(trigger()).toHaveAttribute('aria-expanded', 'true')
    const opts = screen.getAllByRole('option')
    expect(opts).toHaveLength(3)
    expect(screen.getByRole('option', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true')
  })

  it('clicking an option chooses it and closes', async () => {
    const onValueChange = vi.fn()
    render(<Harness onValueChange={onValueChange} />)
    await userEvent.click(trigger())
    await userEvent.click(screen.getByRole('option', { name: 'Gamma' }))
    expect(onValueChange).toHaveBeenCalledWith('c')
    expect(trigger()).toHaveTextContent('Gamma')
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it.each(['Enter', ' ', 'ArrowDown'])('%j opens it', (k) => {
    render(<Harness />)
    key(k)
    expect(trigger()).toHaveAttribute('aria-expanded', 'true')
  })

  it('arrows move the active option, Enter chooses it', () => {
    const onValueChange = vi.fn()
    render(<Harness onValueChange={onValueChange} />)
    key('Enter')
    // Opens on the current value (Alpha).
    expect(trigger().getAttribute('aria-activedescendant'))
      .toBe(screen.getByRole('option', { name: 'Alpha' }).id)
    key('ArrowDown')
    key('ArrowDown')
    expect(trigger().getAttribute('aria-activedescendant'))
      .toBe(screen.getByRole('option', { name: 'Gamma' }).id)
    key('ArrowDown') // stops at the end
    key('ArrowUp')
    key('Enter')
    expect(onValueChange).toHaveBeenCalledWith('b')
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('Space chooses the active option too', () => {
    const onValueChange = vi.fn()
    render(<Harness onValueChange={onValueChange} />)
    key(' ')
    key('ArrowDown')
    key(' ')
    expect(onValueChange).toHaveBeenCalledWith('b')
  })

  it('Home / End jump', () => {
    render(<Harness initial="b" />)
    key('Enter')
    key('End')
    expect(trigger().getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { name: 'Gamma' }).id)
    key('Home')
    expect(trigger().getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { name: 'Alpha' }).id)
  })

  it('Escape closes without choosing and keeps focus on the trigger', () => {
    const onValueChange = vi.fn()
    render(<Harness onValueChange={onValueChange} />)
    trigger().focus()
    key('Enter')
    key('ArrowDown')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
    expect(onValueChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(trigger())
  })

  it('Escape does not reach an enclosing dialog', () => {
    const outer = vi.fn()
    render(<Harness />)
    key('Enter')
    document.addEventListener('keydown', outer, true)
    fireEvent.keyDown(trigger(), { key: 'Escape' })
    document.removeEventListener('keydown', outer, true)
    expect(outer).not.toHaveBeenCalled()
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('disabled cannot open', async () => {
    render(<Harness disabled />)
    expect(trigger()).toBeDisabled()
    key('Enter')
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('has no hardcoded colour in the dark theme, closed or open', async () => {
    const { theme } = renderDark(<Harness />)
    expect(hardcodedColours(theme)).toEqual([])
    await userEvent.click(trigger())
    expect(hardcodedColours(document.body)).toEqual([])
  })
})
