// The ui/ Card primitive (the board's kanban card has its own tests in
// Card.ghost.test.jsx).
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import Card from '../components/ui/Card'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('ui Card', () => {
  it('is rounded-xl; surface + md by default', () => {
    render(<Card>body</Card>)
    const c = cls(screen.getByText('body'))
    expect(c).toContain('rounded-xl')
    expect(c).toContain('bg-[var(--surface-card)]')
    expect(c).toContain('border-[var(--border-default)]')
    expect(c).toContain('p-[var(--pad-lg)]')
  })

  it.each([
    ['surface', 'bg-[var(--surface-card)]'],
    ['raised', 'bg-[var(--surface-raised)]'],
    ['outline', 'bg-transparent'],
  ])('variant %s', (variant, k) => {
    render(<Card variant={variant}>body</Card>)
    expect(cls(screen.getByText('body'))).toContain(k)
  })

  it.each([
    ['sm', 'p-[var(--pad-md)]'],
    ['md', 'p-[var(--pad-lg)]'],
    ['lg', 'p-[var(--pad-xl)]'],
  ])('padding %s', (padding, k) => {
    render(<Card padding={padding}>body</Card>)
    expect(cls(screen.getByText('body'))).toContain(k)
  })

  it('renders as another element', () => {
    render(<Card as="section">body</Card>)
    expect(screen.getByText('body').tagName).toBe('SECTION')
  })

  it.each(['surface', 'raised', 'outline'])('%s has no hardcoded colour in the dark theme', (variant) => {
    const { theme } = renderDark(<Card variant={variant}>x</Card>)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
