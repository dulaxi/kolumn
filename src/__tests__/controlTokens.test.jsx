// Control heights and layout rhythm are tokens (plan 2026-12-09 Task 4).
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

afterEach(() => cleanup())

const css = readFileSync(join(resolve(__dirname, '..'), 'index.css'), 'utf8')
const cls = (el) => el.className.split(/\s+/)

describe('control height tokens', () => {
  it.each(['sm', 'md'])('Button %s is 28px', (size) => {
    render(<Button size={size}>Go</Button>)
    expect(cls(screen.getByRole('button'))).toContain('h-control')
  })
  it('Button default is 28px', () => {
    render(<Button>Go</Button>)
    expect(cls(screen.getByRole('button'))).toContain('h-control')
  })
  it.each(['lg', 'xl', 'cta'])('Button %s is 40px', (size) => {
    render(<Button size={size}>Go</Button>)
    expect(cls(screen.getByRole('button'))).toContain('h-control-lg')
  })
  it.each([[undefined, 'h-control'], ['filled', 'h-control'], ['large', 'h-control-lg']])(
    'Input %s carries %s',
    (variant, token) => {
      render(<Input variant={variant} aria-label="f" />)
      expect(cls(screen.getByLabelText('f'))).toContain(token)
    },
  )
  it('declares the spacing tokens in @theme', () => {
    expect(css).toMatch(/--spacing-control-xs:\s*24px/)
    expect(css).toMatch(/--spacing-control:\s*28px/)
    expect(css).toMatch(/--spacing-control-lg:\s*40px/)
  })
  it('declares pad and gap vars in a plain :root block', () => {
    const root = css.match(/^:root\s*\{([\s\S]*?)\n\}/m)[1]
    expect(root).toMatch(/--pad-md:\s*12px/)
    expect(root).toMatch(/--gap-lg:\s*28px/)
  })
})
