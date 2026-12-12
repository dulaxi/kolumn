import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Checkbox from '../components/ui/Checkbox'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

function Harness(props) {
  const [checked, setChecked] = useState(false)
  return <Checkbox checked={checked} onCheckedChange={setChecked} {...props} />
}

describe('Checkbox', () => {
  it('is a role=checkbox with aria-checked', () => {
    render(<Checkbox checked={false} onCheckedChange={() => {}} label="Agree" />)
    const box = screen.getByRole('checkbox', { name: 'Agree' })
    expect(box).toHaveAttribute('aria-checked', 'false')
  })

  it('is a 16px box with a 6px radius (claude.ai 5px → rounded-md)', () => {
    render(<Checkbox checked={false} onCheckedChange={() => {}} aria-label="x" />)
    const c = cls(screen.getByRole('checkbox'))
    for (const k of ['w-4', 'h-4', 'rounded-md']) expect(c).toContain(k)
  })

  it('checked: --fill-accent box with a white (--text-on-fill) tick', () => {
    render(<Checkbox checked onCheckedChange={() => {}} aria-label="x" />)
    const box = screen.getByRole('checkbox')
    expect(box).toHaveAttribute('aria-checked', 'true')
    expect(cls(box)).toContain('bg-[var(--fill-accent)]')
    expect(cls(box)).toContain('text-[var(--text-on-fill)]')
    expect(box.querySelector('svg')).not.toBeNull()
  })

  it('unchecked shows no tick', () => {
    render(<Checkbox checked={false} onCheckedChange={() => {}} aria-label="x" />)
    expect(screen.getByRole('checkbox').querySelector('svg')).toBeNull()
  })

  it('click toggles', async () => {
    render(<Harness aria-label="x" />)
    const box = screen.getByRole('checkbox')
    await userEvent.click(box)
    expect(box).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(box)
    expect(box).toHaveAttribute('aria-checked', 'false')
  })

  it('clicking the label toggles', async () => {
    render(<Harness label="Remember me" />)
    await userEvent.click(screen.getByText('Remember me'))
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true')
  })

  it('Space toggles; Enter does not (WAI-ARIA checkbox)', async () => {
    render(<Harness aria-label="x" />)
    const box = screen.getByRole('checkbox')
    box.focus()
    await userEvent.keyboard(' ')
    expect(box).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{Enter}')
    expect(box).toHaveAttribute('aria-checked', 'true')
  })

  it('disabled does not toggle', async () => {
    const onCheckedChange = vi.fn()
    render(<Checkbox checked={false} onCheckedChange={onCheckedChange} disabled aria-label="x" />)
    const box = screen.getByRole('checkbox')
    expect(box).toBeDisabled()
    fireEvent.click(box)
    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it('carries the blue focus ring 1px out, so it shows on the blue checked fill', () => {
    render(<Checkbox checked onCheckedChange={() => {}} aria-label="x" />)
    const c = cls(screen.getByRole('checkbox'))
    expect(c).toContain('focus-visible:outline-[var(--fill-accent)]')
    expect(c).toContain('focus-visible:outline-offset-1')
  })

  it.each([true, false])('checked=%s has no hardcoded colour in the dark theme', (checked) => {
    const { theme } = renderDark(<Checkbox checked={checked} onCheckedChange={() => {}} label="x" />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
