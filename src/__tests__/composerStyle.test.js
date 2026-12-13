import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COMPOSER_SHELL, COMPOSER_BAR, COMPOSER_TEXT, PANEL, CMD_TOKEN, BLANK_TOKEN, PLAIN_TOKEN } from '../constants/composer'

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

  // Composer design picks (owner, 2026-12-12; composer review findings 4-14).
  it('the slash and @ panels are floating menus: the popover surface and overlay ring, not the composer shell', () => {
    expect(PANEL).toContain('bg-[var(--surface-popover)]')
    expect(PANEL).toContain('shadow-[var(--overlay-ring),var(--shadow-overlay)]')
    expect(PANEL).not.toContain('chat-input-shadow')
    expect(PANEL).not.toContain('surface-card')
    const slash = src('components/board/composer/SlashPanel.jsx')
    expect(slash).toContain('w-[380px]')
    expect(slash).not.toMatch(/right-0/)
  })

  it('dropdown carets are 16px with no disclosure exemption', () => {
    for (const f of ['ScopeModePickers', 'SelectionMenu', 'CommandForm']) {
      const s = src(`components/board/composer/${f}.jsx`)
      expect(s).not.toContain('data-icon-exempt="disclosure"')
      expect(s).not.toMatch(/CaretDown size=\{12\}/)
    }
  })

  it('command-form blanks hover on the secondary fill and press darker when open', () => {
    const s = src('components/board/composer/CommandForm.jsx')
    expect(s).toContain('hover:bg-[var(--fill-secondary-hover)]')
    expect(s).toContain('aria-expanded:bg-[var(--fill-secondary-active)]')
    expect(s).not.toContain('aria-expanded:bg-[var(--fill-ghost-hover)]')
  })

  it('the command chip is the field face: 15px sans on the 21px line, 6px sides and corners (option C)', () => {
    expect(CMD_TOKEN).toContain('text-composer')
    expect(CMD_TOKEN).toContain('pb-0.5')
    expect(CMD_TOKEN).toContain('px-1.5')
    expect(CMD_TOKEN).toContain('rounded-md')
    expect(CMD_TOKEN).toContain('bg-[var(--label-blue-bg)]')
    expect(CMD_TOKEN).toContain('text-[var(--text-accent)]')
    expect(CMD_TOKEN).not.toMatch(/font-mono|text-footnote|\bh-6\b/)
  })

  it('the smart hint chip underlines on hover and tints when pressed', () => {
    const s = src('components/board/composer/BarField.jsx')
    expect(s).toContain('hover:underline')
    expect(s).toContain('active:bg-[var(--label-blue-bg-active)]')
    expect(src('index.css').match(/--label-blue-bg-active:/g)).toHaveLength(2)
  })

  it('the Connector and Rename dialogs are simple dialogs: 400px, 14px body', () => {
    for (const f of ['ConnectorDialog', 'RenameCardDialog']) {
      const s = src(`components/board/composer/${f}.jsx`)
      expect(s).toContain('w-[400px] max-w-[calc(100vw-2rem)]')
      expect(s).not.toContain('max-w-md')
      expect(s).not.toContain('text-prose')
    }
    expect(src('components/board/composer/ConnectorDialog.jsx')).toContain('text-body')
  })

  it('the command form\'s blank shares the chip\'s face, so the two line up (owner, option C)', () => {
    expect(BLANK_TOKEN).toContain('text-composer')
    expect(BLANK_TOKEN).toContain('pb-0.5')
    expect(BLANK_TOKEN).toContain('px-1.5')
    expect(BLANK_TOKEN).toContain('rounded-md')
    expect(BLANK_TOKEN).not.toMatch(/\bh-6\b|text-body/)
    // Context chips keep CARD_TOKEN's 24px row.
    expect(PLAIN_TOKEN).toContain('h-6')
  })
})
