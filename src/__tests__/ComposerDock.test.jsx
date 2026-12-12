import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import ComposerDock from '../components/board/composer/ComposerDock'
import { useSettingsStore } from '../store/settingsStore'
import { isMacPlatform } from '../hooks/useKeyboardShortcuts'
import { DRAWER_MS } from '../constants/motion'

const mod = () => (isMacPlatform() ? { metaKey: true } : { ctrlKey: true })

function setup() {
  return render(
    <ComposerDock dockRef={{ current: null }}>
      <textarea aria-label="Composer field" />
    </ComposerDock>,
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  // Run requestAnimationFrame callbacks on the fake clock.
  vi.stubGlobal('requestAnimationFrame', (cb) => setTimeout(cb, 16))
  vi.stubGlobal('cancelAnimationFrame', (id) => clearTimeout(id))
  useSettingsStore.setState({ composerHidden: false })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ComposerDock', () => {
  it('clicking the grab bar slides the composer away, then leaves only the handle', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Hide composer' }))
    expect(useSettingsStore.getState().composerHidden).toBe(true)
    // Still in the layout (and inert) while it slides.
    expect(screen.queryByRole('button', { name: 'Show composer' })).toBeNull()
    act(() => { vi.advanceTimersByTime(DRAWER_MS) })
    expect(screen.getByRole('button', { name: 'Show composer' })).toBeTruthy()
    expect(screen.queryByLabelText('Composer field')).toBeNull()
  })

  it('a short drag is not enough; a long drag down hides it', () => {
    setup()
    const grab = screen.getByRole('button', { name: 'Hide composer' })
    fireEvent.pointerDown(grab, { clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(grab, { clientY: 120, pointerId: 1 })
    fireEvent.pointerUp(grab, { clientY: 120, pointerId: 1 })
    fireEvent.click(grab) // the click that ends a drag is not a toggle
    expect(useSettingsStore.getState().composerHidden).toBe(false)
    fireEvent.pointerDown(grab, { clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(grab, { clientY: 160, pointerId: 1 })
    fireEvent.pointerUp(grab, { clientY: 160, pointerId: 1 })
    expect(useSettingsStore.getState().composerHidden).toBe(true)
  })

  it('starts put away when the setting says so, and the handle brings it back', () => {
    useSettingsStore.setState({ composerHidden: true })
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Show composer' }))
    act(() => { vi.advanceTimersByTime(40) })
    expect(useSettingsStore.getState().composerHidden).toBe(false)
    expect(screen.getByLabelText('Composer field')).toBeTruthy()
  })

  it('⌘J brings it back and focuses the field', () => {
    useSettingsStore.setState({ composerHidden: true })
    setup()
    fireEvent.keyDown(document, { key: 'j', ...mod() })
    act(() => { vi.advanceTimersByTime(40 + DRAWER_MS) })
    expect(useSettingsStore.getState().composerHidden).toBe(false)
    expect(document.activeElement).toBe(screen.getByLabelText('Composer field'))
  })
})
