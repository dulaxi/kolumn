import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import Field from '../components/ui/Field'
import Input from '../components/ui/Input'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('Field', () => {
  it('labels its control: 13px w500 label tied by htmlFor', () => {
    render(<Field label="Name" htmlFor="n"><Input id="n" /></Field>)
    const input = screen.getByLabelText('Name')
    expect(input.id).toBe('n')
    const label = screen.getByText('Name')
    expect(label.tagName).toBe('LABEL')
    expect(cls(label)).toContain('text-footnote')
    expect(cls(label)).toContain('font-medium')
  })

  it('help is a 12px secondary line the control is described by', () => {
    render(<Field label="Name" htmlFor="n" help="Shown to your team"><Input id="n" /></Field>)
    const help = screen.getByText('Shown to your team')
    expect(cls(help)).toContain('text-caption')
    expect(cls(help)).toContain('text-[var(--text-secondary)]')
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Shown to your team')
  })

  it('error renders a FieldError, replaces help and marks the control invalid', () => {
    render(<Field label="Name" htmlFor="n" help="Help" error="Required"><Input id="n" /></Field>)
    expect(screen.getByRole('alert')).toHaveTextContent('Required')
    expect(screen.queryByText('Help')).toBeNull()
    const input = screen.getByLabelText('Name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Required')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(
      <Field label="Name" htmlFor="n" help="h" error="e"><Input id="n" /></Field>,
    )
    expect(hardcodedColours(theme)).toEqual([])
  })
})
