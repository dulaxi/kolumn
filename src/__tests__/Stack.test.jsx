import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { Stack, Row } from '../components/ui/Stack'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

describe('Stack / Row', () => {
  it('Stack is a column with the md gap by default', () => {
    render(<Stack data-testid="s">a</Stack>)
    const c = cls(screen.getByTestId('s'))
    expect(c).toContain('flex')
    expect(c).toContain('flex-col')
    expect(c).toContain('gap-[var(--gap-md)]')
  })

  it.each(['xs', 'sm', 'md', 'lg', 'xl'])('gap %s reads --gap-%s', (gap) => {
    render(<Stack gap={gap} data-testid="s">a</Stack>)
    expect(cls(screen.getByTestId('s'))).toContain(`gap-[var(--gap-${gap})]`)
  })

  it('Row is a centred row', () => {
    render(<Row gap="sm" data-testid="r">a</Row>)
    const c = cls(screen.getByTestId('r'))
    expect(c).toContain('flex-row')
    expect(c).toContain('items-center')
    expect(c).toContain('gap-[var(--gap-sm)]')
  })

  it('as changes the element', () => {
    render(<Stack as="ul" data-testid="s"><li>a</li></Stack>)
    expect(screen.getByTestId('s').tagName).toBe('UL')
  })

  it('has no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(<Stack><Row>a</Row></Stack>)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
