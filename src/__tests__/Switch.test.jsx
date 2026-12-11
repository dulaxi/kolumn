import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Switch from '../components/ui/Switch'
import { renderDark, hardcodedColours } from './uiDarkTheme'

afterEach(() => cleanup())
const cls = (el) => el.className.split(/\s+/)

function Harness(props) {
  const [checked, setChecked] = useState(false)
  return <Switch checked={checked} onCheckedChange={setChecked} {...props} />
}

describe('Switch', () => {
  it('is a role=switch, 32×18 track', () => {
    render(<Switch checked={false} onCheckedChange={() => {}} label="Notifications" />)
    const sw = screen.getByRole('switch', { name: 'Notifications' })
    expect(sw).toHaveAttribute('aria-checked', 'false')
    const c = cls(sw)
    expect(c).toContain('w-8')
    expect(c).toContain('h-[18px]')
    expect(c).toContain('rounded-full')
  })

  it('on: accent-blue track, thumb slid across', () => {
    render(<Switch checked onCheckedChange={() => {}} aria-label="x" />)
    const sw = screen.getByRole('switch')
    expect(cls(sw)).toContain('bg-[var(--fill-accent)]')
    const thumb = sw.querySelector('[data-thumb]')
    expect(cls(thumb)).toContain('translate-x-[14px]')
  })

  it('off: the off-track token, thumb at rest', () => {
    render(<Switch checked={false} onCheckedChange={() => {}} aria-label="x" />)
    const sw = screen.getByRole('switch')
    expect(cls(sw)).toContain('bg-[var(--switch-track-off)]')
    expect(cls(sw.querySelector('[data-thumb]'))).toContain('translate-x-0')
  })

  it('thumb is 14px, inset 2px', () => {
    render(<Switch checked={false} onCheckedChange={() => {}} aria-label="x" />)
    const c = cls(screen.getByRole('switch').querySelector('[data-thumb]'))
    for (const k of ['w-3.5', 'h-3.5', 'top-0.5', 'left-0.5', 'bg-[var(--fill-on-accent)]']) expect(c).toContain(k)
  })

  it('click and Space toggle', async () => {
    render(<Harness aria-label="x" />)
    const sw = screen.getByRole('switch')
    await userEvent.click(sw)
    expect(sw).toHaveAttribute('aria-checked', 'true')
    sw.focus()
    await userEvent.keyboard(' ')
    expect(sw).toHaveAttribute('aria-checked', 'false')
  })

  it('clicking the label toggles', async () => {
    render(<Harness label="Sounds" />)
    await userEvent.click(screen.getByText('Sounds'))
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
  })

  it('disabled does not toggle', () => {
    const onCheckedChange = vi.fn()
    render(<Switch checked={false} onCheckedChange={onCheckedChange} disabled aria-label="x" />)
    fireEvent.click(screen.getByRole('switch'))
    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it.each([true, false])('checked=%s has no hardcoded colour in the dark theme', (checked) => {
    const { theme } = renderDark(<Switch checked={checked} onCheckedChange={() => {}} label="x" />)
    expect(hardcodedColours(theme)).toEqual([])
  })
})
