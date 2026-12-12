import { describe, test, expect } from 'vitest'
import { persistedSettings, useSettingsStore } from '../store/settingsStore'

// Audit B25: transient UI flags must not come back on reload.
describe('persisted settings', () => {
  test('leave out the mobile menu and workspace sidebar flags', () => {
    const saved = persistedSettings({ theme: 'dark', sidebarCollapsed: false, mobileMenuOpen: true, workspaceSidebarOpen: false, _sidebarBeforeWorkspace: false })
    expect(saved).toEqual({ theme: 'dark', sidebarCollapsed: false })
  })

  test('save the sidebar state the workspace sidebar would restore', () => {
    const saved = persistedSettings({ sidebarCollapsed: true, workspaceSidebarOpen: true, _sidebarBeforeWorkspace: false })
    expect(saved).toEqual({ sidebarCollapsed: false })
  })

  test('the store writes through it', () => {
    useSettingsStore.getState().toggleMobileMenu()
    const raw = JSON.parse(localStorage.getItem('kolumn-settings'))
    expect(raw.state).not.toHaveProperty('mobileMenuOpen')
    useSettingsStore.getState().closeMobileMenu()
  })
})
