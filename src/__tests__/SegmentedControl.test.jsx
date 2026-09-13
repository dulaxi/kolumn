import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SegmentedControl from '../components/ui/SegmentedControl'

afterEach(() => cleanup())

const OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

describe('SegmentedControl', () => {
  test('renders a radiogroup with one radio per option', () => {
    render(<SegmentedControl options={OPTIONS} value="light" onChange={() => {}} ariaLabel="Appearance" />)
    expect(screen.getByRole('radiogroup', { name: 'Appearance' })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
  })

  test('marks the selected option aria-checked and gives it the only tab stop', () => {
    render(<SegmentedControl options={OPTIONS} value="light" onChange={() => {}} ariaLabel="Appearance" />)
    const radios = screen.getAllByRole('radio')
    expect(radios[1].getAttribute('aria-checked')).toBe('true')
    expect(radios[1].tabIndex).toBe(0)
    expect(radios[0].getAttribute('aria-checked')).toBe('false')
    expect(radios[0].tabIndex).toBe(-1)
  })

  test('click selects an option', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl options={OPTIONS} value="light" onChange={onChange} ariaLabel="Appearance" />)
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(onChange).toHaveBeenCalledWith('dark')
  })

  test('arrow keys move the selection and wrap', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl options={OPTIONS} value="dark" onChange={onChange} ariaLabel="Appearance" />)
    screen.getByRole('radio', { name: 'Dark' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith('system') // wraps past the end
    onChange.mockClear()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenCalledWith('light')
  })

  test('icon-only options use ariaLabel for the accessible name', () => {
    render(
      <SegmentedControl
        options={[{ value: 'a', icon: <svg data-testid="ic" />, ariaLabel: 'Alpha' }, { value: 'b', label: 'Beta' }]}
        value="a"
        onChange={() => {}}
        ariaLabel="Test"
      />,
    )
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeTruthy()
  })

  test('flush drops the track inset so the thumb fills it', () => {
    // Inset, the thumb is 4px shorter than the plain buttons beside it in the
    // board toolbar — and being the only light object in the row, it is what
    // the eye measures those buttons against.
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]

    const { container: inset, unmount } = render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="Inset" />,
    )
    const insetTrack = inset.querySelector('[role=radiogroup]').getAttribute('class')
    expect(insetTrack).toMatch(/(^|\s)p-0\.5(\s|$)/)
    expect(inset.querySelector('span[aria-hidden="true"]').getAttribute('class')).toContain('top-0.5')
    unmount()

    const { container: flush } = render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="Flush" flush />,
    )
    const flushTrack = flush.querySelector('[role=radiogroup]').getAttribute('class')
    expect(flushTrack).not.toMatch(/(^|\s)p-0\.5(\s|$)/)
    const thumb = flush.querySelector('span[aria-hidden="true"]').getAttribute('class')
    expect(thumb).toMatch(/(^|\s)top-0(\s|$)/)
    expect(thumb).toMatch(/(^|\s)bottom-0(\s|$)/)
    // Filling the track, the thumb takes the track's radius rather than the
    // smaller one meant for a shape sitting inside it.
    expect(thumb).toContain('rounded-lg')
    expect(thumb).not.toContain('rounded-[6px]')
  })

  test('flush also matches the skin of the buttons beside it', () => {
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
    const render1 = (props) => {
      const { container, unmount } = render(
        <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="T" {...props} />,
      )
      const out = {
        track: container.querySelector('[role=radiogroup]').getAttribute('class'),
        thumb: container.querySelector('span[aria-hidden="true"]').getAttribute('class'),
        unselected: [...container.querySelectorAll('[role=radio]')]
          .find((e) => e.getAttribute('aria-checked') === 'false').getAttribute('class'),
      }
      unmount()
      return out
    }

    const inset = render1({})
    const flush = render1({ flush: true })

    // The track sits in a button's slot, so it casts a button's shadow —
    // buttonStyles' SHAPE verbatim.
    expect(flush.track).toContain('shadow-[0_1px_2px_rgba(27,27,24,0.05)]')
    expect(inset.track).not.toContain('shadow-[0_1px_2px_rgba(27,27,24,0.05)]')

    // The shadow belongs to the track, which is the object in the button's
    // slot. The thumb sits inside it and casts nothing — a shadow nested in a
    // shadow reads as two stacked surfaces where there is one. Same for the
    // border: white on --surface-raised separates them without an outline.
    expect(flush.thumb).not.toContain('shadow')
    expect(flush.thumb).not.toContain('border')
    // Inset, the thumb really does float above the track, so it keeps both.
    expect(inset.thumb).toContain('shadow-sm')
    expect(inset.thumb).toContain('border')

    // Flush and resting on the first option, the thumb is plain — see the
    // departure test below for why.
    expect(flush.thumb).toContain('bg-[var(--surface-card)]')
    expect(inset.thumb).toContain('bg-[var(--surface-card)]')

    // The unselected half behaves like the buttons either side of it.
    expect(flush.unselected).toContain('hover:bg-[var(--surface-hover)]')
    expect(flush.unselected).toContain('text-[var(--text-primary)]')
    expect(inset.unselected).toContain('text-[var(--text-secondary)]')
    expect(inset.unselected).not.toContain('hover:bg-')
  })

  test('flush: the mauve wash marks a departure from the default, not a selection', () => {
    // The toolbar's mauve wash means "not at rest" — the Filter button beside
    // this one is mauve only once filters are actually on. A two-state switch
    // always has something selected, so washing whichever half is chosen would
    // make the wash mean nothing.
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
    const thumbFor = (value, props = {}) => {
      const { container, unmount } = render(
        <SegmentedControl options={opts} value={value} onChange={() => {}} ariaLabel="T" {...props} />,
      )
      const cls = container.querySelector('span[aria-hidden="true"]').getAttribute('class')
      unmount()
      return cls
    }

    expect(thumbFor('a', { flush: true })).toContain('bg-[var(--surface-card)]')
    expect(thumbFor('a', { flush: true })).not.toContain('btn-primary-bg')
    expect(thumbFor('b', { flush: true })).toContain('bg-[var(--btn-primary-bg)]')

    // --surface-card, not --surface-raised: the toolbar overrides the track to
    // --surface-raised, so a raised thumb would be the track's own colour and
    // vanish into it.
    expect(thumbFor('a', { flush: true })).not.toContain('surface-raised')

    // Inset is a selection marker, not a state report, so it never fills.
    expect(thumbFor('b')).toContain('bg-[var(--surface-card)]')
    expect(thumbFor('b')).not.toContain('btn-primary-bg')
  })

  test('the glyph inverts on the ink thumb and only there', () => {
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
    const selectedClass = (value, props = {}) => {
      const { container, unmount } = render(
        <SegmentedControl options={opts} value={value} onChange={() => {}} ariaLabel="T" {...props} />,
      )
      const cls = [...container.querySelectorAll('[role=radio]')]
        .find((e) => e.getAttribute('aria-checked') === 'true').getAttribute('class')
      unmount()
      return cls
    }

    // Ink thumb: the label has to invert or it disappears into its own fill.
    expect(selectedClass('b', { flush: true })).toContain('text-[var(--btn-primary-text)]')
    // Resting on the plain thumb, and inset anywhere, it stays ink-on-light.
    expect(selectedClass('a', { flush: true })).toContain('text-[var(--text-primary)]')
    expect(selectedClass('b')).toContain('text-[var(--text-primary)]')
  })

  test('only the unselected segment takes a hover fill', () => {
    // Segments sit above the thumb, so a background on the selected one paints
    // over the white pill instead of sitting behind it.
    const { container } = render(
      <SegmentedControl
        options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]}
        value="a" onChange={() => {}} ariaLabel="T" flush
      />,
    )
    const selected = [...container.querySelectorAll('[role=radio]')]
      .find((e) => e.getAttribute('aria-checked') === 'true').getAttribute('class')
    expect(selected).not.toContain('hover:bg-')
  })

  test('the selected icon only takes Phosphor fill weight when asked', () => {
    // The board toolbar opts out: its icons are line drawings whose meaning
    // lives in the strokes, and the sliding thumb already marks the selection.
    const Icon = (props) => <svg data-testid="icon" data-weight={props.weight} />
    const opts = [{ value: 'a', icon: <Icon />, ariaLabel: 'Alpha' }]

    const { unmount } = render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="On" />,
    )
    expect(screen.getByTestId('icon').getAttribute('data-weight')).toBe('fill')
    unmount()

    render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="Off" fillSelectedIcon={false} />,
    )
    expect(screen.getByTestId('icon').getAttribute('data-weight')).toBe('regular')
  })
})
