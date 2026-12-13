import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import WorkspaceColorPicker from '../components/workspace/WorkspaceColorPicker'
import { WORKSPACE_COLORS } from '../constants/colors'

const label = (n) => n.charAt(0).toUpperCase() + n.slice(1).replace(/-/g, ' ')

describe('WorkspaceColorPicker', () => {
  it('renders a swatch button for every WORKSPACE_COLORS entry', () => {
    render(<WorkspaceColorPicker value={null} onChange={() => {}} />)
    for (const c of WORKSPACE_COLORS) {
      expect(screen.getByRole('button', { name: label(c.name) })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('button').length).toBe(WORKSPACE_COLORS.length)
  })

  it('marks the swatch matching `value` as selected via aria-pressed', () => {
    render(<WorkspaceColorPicker value="copper" onChange={() => {}} />)
    const copper = screen.getByRole('button', { name: 'Copper' })
    expect(copper).toHaveAttribute('aria-pressed', 'true')
    const lime = screen.getByRole('button', { name: 'Lime' })
    expect(lime).toHaveAttribute('aria-pressed', 'false')
  })

  it('does not mark any swatch selected for a legacy/non-matching value', () => {
    render(<WorkspaceColorPicker value="cube" onChange={() => {}} />)
    for (const c of WORKSPACE_COLORS) {
      expect(screen.getByRole('button', { name: label(c.name) })).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('calls onChange with the swatch name when a swatch is clicked', () => {
    const onChange = vi.fn()
    render(<WorkspaceColorPicker value={null} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Honey' }))
    expect(onChange).toHaveBeenCalledWith('honey')
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
