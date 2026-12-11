import { describe, it, expect } from 'vitest'
import { cn } from '../utils/cn'

const split = (s) => s.split(' ')

describe('cn', () => {
  it('joins strings, skips falsy, flattens arrays', () => {
    expect(cn('a', false, null, undefined, '', ['b', ['c', 0]])).toBe('a b c')
    expect(cn()).toBe('')
  })

  it('a later py-0 beats a base py-16 (the workspaces centring bug)', () => {
    expect(cn('flex py-16', 'py-0')).toBe('flex py-0')
  })

  it('keeps a size role and an arbitrary colour together', () => {
    expect(split(cn('text-body', 'text-[var(--text-primary)]'))).toEqual(['text-body', 'text-[var(--text-primary)]'])
    expect(split(cn('text-[var(--text-secondary)] text-caption'))).toEqual(['text-[var(--text-secondary)]', 'text-caption'])
    expect(split(cn('text-mk-lead text-[var(--color-ink)]'))).toEqual(['text-mk-lead', 'text-[var(--color-ink)]'])
    expect(split(cn('text-body text-[color:var(--x)]'))).toEqual(['text-body', 'text-[color:var(--x)]'])
  })

  it('a later size role beats an earlier one', () => {
    expect(cn('text-body', 'text-caption')).toBe('text-caption')
    expect(cn('text-[13px]', 'text-page-title')).toBe('text-page-title')
    expect(cn('text-hero', 'text-[13px]')).toBe('text-[13px]')
  })

  it('a later colour beats an earlier one', () => {
    expect(cn('text-[var(--text-muted)]', 'text-[var(--text-danger)]')).toBe('text-[var(--text-danger)]')
    expect(cn('bg-[var(--surface-card)]', 'bg-[var(--surface-raised)]')).toBe('bg-[var(--surface-raised)]')
  })

  it('a size role keeps an earlier leading-* (v4 leading beats the role in any order)', () => {
    expect(split(cn('leading-5', 'text-body'))).toEqual(['leading-5', 'text-body'])
  })

  it('knows the radius steps', () => {
    expect(cn('rounded-xl', 'rounded-field')).toBe('rounded-field')
    expect(cn('rounded-menu', 'rounded-full')).toBe('rounded-full')
    expect(cn('rounded-bubble rounded-panel')).toBe('rounded-panel')
  })

  it('knows the control and bar heights', () => {
    expect(cn('h-control', 'h-control-lg')).toBe('h-control-lg')
    expect(cn('min-h-control-xs', 'min-h-bar')).toBe('min-h-bar')
    expect(cn('size-control', 'size-control-xs')).toBe('size-control-xs')
    expect(split(cn('h-control', 'w-control'))).toEqual(['h-control', 'w-control'])
  })

  it('knows the shadows and easings', () => {
    expect(cn('shadow-raised', 'shadow-none')).toBe('shadow-none')
    expect(cn('shadow-[var(--overlay-ring),var(--shadow-dialog)]', 'shadow-none')).toBe('shadow-none')
    expect(cn('shadow-none', 'shadow-[var(--focus-halo)]')).toBe('shadow-[var(--focus-halo)]')
    expect(split(cn('shadow-[var(--overlay-ring),var(--shadow-overlay)]', 'shadow-[color:var(--x)]'))).toHaveLength(2)
    expect(cn('ease-hover', 'ease-enter')).toBe('ease-enter')
  })

  it('leaves unrelated classes and variants alone', () => {
    expect(cn('hover:bg-[var(--fill-hover)]', 'bg-[var(--fill-secondary)]')).toBe('hover:bg-[var(--fill-hover)] bg-[var(--fill-secondary)]')
    expect(cn('px-3 py-2', 'pt-0')).toBe('px-3 py-2 pt-0')
  })
})
