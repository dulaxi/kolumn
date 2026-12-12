import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COMPOSER_SHELL, COMPOSER_BAR, COMPOSER_TEXT } from '../constants/composer'

const src = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')

// Every chat-style input wears one shell (claude.ai's, 2026-12-09) so the
// dashboard, chat page and board composer can't drift apart again.
describe('composer style', () => {
  it('is claude.ai’s static shell: 14px (rounded-menu), shared shadow, no state changes', () => {
    for (const cls of [COMPOSER_SHELL, COMPOSER_BAR]) {
      expect(cls).toContain('rounded-menu')
      expect(cls).toContain('shadow-[var(--chat-input-shadow)]')
      expect(cls).not.toMatch(/hover:|focus-within:/)
    }
    expect(COMPOSER_TEXT).toContain('leading-[21px]')
  })

  it('is the only composer styling in ChatInput and the board composer', () => {
    expect(src('components/chat/ChatInput.jsx')).toContain('COMPOSER_SHELL')
    expect(src('components/board/composer/BoardComposer.jsx')).toContain('COMPOSER_BAR')
    for (const f of ['components/chat/ChatInput.jsx', 'components/board/composer/BoardComposer.jsx']) {
      expect(src(f)).not.toMatch(/rounded-\[20px\]|rgba\(224,219,213|chat-input-shadow-(hover|focus)/)
    }
  })

  it('has one shadow token, themed through --border-default', () => {
    const css = src('index.css')
    expect(css).not.toMatch(/--chat-input-shadow-(hover|focus)/)
    expect(css.match(/--chat-input-shadow:[^;]*var\(--border-default\)/g)).toHaveLength(2)
  })
})
