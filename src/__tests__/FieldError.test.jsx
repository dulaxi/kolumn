import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import FieldError from '../components/ui/FieldError'

describe('FieldError', () => {
  it('renders the message as a 13px sans danger line with no icon (claude.ai, 2026-12-09)', () => {
    const { container } = render(<FieldError>Already invited</FieldError>)
    const el = screen.getByRole('alert')
    expect(el).toHaveTextContent('Already invited')
    expect(el.className).not.toContain('font-mono')
    expect(el.className).toContain('text-footnote')
    expect(el.className).toContain('text-[var(--text-danger)]')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('renders nothing when children is falsy', () => {
    const { container } = render(<FieldError>{''}</FieldError>)
    expect(container).toBeEmptyDOMElement()
  })
})
