import { describe, test, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import ShortcutsSheet from '../components/ShortcutsSheet'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const keysFor = (desc) =>
  [...screen.getByText(desc).closest('li').querySelectorAll('kbd')].map((k) => k.textContent)

describe('ShortcutsSheet', () => {
  test('shows ⌘ on a Mac, one chip per key', () => {
    vi.stubGlobal('navigator', { ...navigator, platform: 'MacIntel' })
    render(<ShortcutsSheet open onClose={() => {}} />)
    expect(keysFor('Open search')).toEqual(['⌘', 'K'])
  })

  test('shows Ctrl elsewhere', () => {
    vi.stubGlobal('navigator', { ...navigator, platform: 'Win32' })
    render(<ShortcutsSheet open onClose={() => {}} />)
    expect(keysFor('Toggle sidebar')).toEqual(['Ctrl', 'B'])
  })

  test('has a close button', () => {
    const onClose = vi.fn()
    render(<ShortcutsSheet open onClose={onClose} />)
    screen.getByRole('button', { name: 'Close' }).click()
    expect(onClose).toHaveBeenCalled()
  })
})
