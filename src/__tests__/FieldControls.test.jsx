// Field passes `error` to its child. Every ui/ control must take it as a
// look + aria-invalid and never forward it to the DOM (React would warn
// about an unknown `error` attribute on a <button>). Review fix, Task 6.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import Field from '../components/ui/Field'
import Select from '../components/ui/Select'
import Checkbox from '../components/ui/Checkbox'
import Switch from '../components/ui/Switch'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
const cls = (el) => el.className.split(/\s+/)

const CASES = [
  ['Select', 'combobox', <Select id="c" value="a" onValueChange={() => {}} options={[{ value: 'a', label: 'A' }]} />],
  ['Checkbox', 'checkbox', <Checkbox id="c" checked={false} onCheckedChange={() => {}} />],
  ['Switch', 'switch', <Switch id="c" checked={false} onCheckedChange={() => {}} />],
]

describe('Field error on a ui/ control', () => {
  it.each(CASES)('%s: aria-invalid, no `error` attribute, no React warning', (_, role, control) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<Field label="Pick" htmlFor="c" error="Required">{control}</Field>)
    const el = screen.getByRole(role)
    expect(el).toHaveAttribute('aria-invalid', 'true')
    expect(el).not.toHaveAttribute('error')
    expect(el).toHaveAccessibleDescription('Required')
    expect(spy).not.toHaveBeenCalled()
  })

  it.each(CASES)('%s: valid by default — no aria-invalid', (_, role, control) => {
    render(<Field label="Pick" htmlFor="c">{control}</Field>)
    expect(screen.getByRole(role)).not.toHaveAttribute('aria-invalid')
  })

  it('Select error: Input\'s danger border, which survives focus, no blue', () => {
    render(<Select aria-label="s" error value="a" onValueChange={() => {}} options={[{ value: 'a', label: 'A' }]} />)
    const c = cls(screen.getByRole('combobox'))
    expect(c).toContain('border-[var(--text-danger)]')
    expect(c).toContain('focus-visible:border-[var(--text-danger)]')
    expect(c).not.toContain('focus-visible:border-[var(--fill-accent)]')
  })

  it('Checkbox error: the unchecked box takes the danger edge; checked stays accent', () => {
    const { rerender } = render(<Checkbox aria-label="c" error checked={false} onCheckedChange={() => {}} />)
    expect(cls(screen.getByRole('checkbox'))).toContain('border-[var(--text-danger)]')
    rerender(<Checkbox aria-label="c" error checked onCheckedChange={() => {}} />)
    expect(cls(screen.getByRole('checkbox'))).toContain('bg-[var(--fill-accent)]')
  })

  it.each(CASES)('%s with error has no hardcoded colour in the dark theme', (_, __, control) => {
    const { theme } = renderDark(<Field label="Pick" htmlFor="c" error="Required">{control}</Field>)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
