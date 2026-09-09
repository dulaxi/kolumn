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

  test('an icon-only segment is square; one with a label keeps its padding', () => {
    // px-3 around a 16px glyph makes a 40px box that reads as a squat
    // rectangle beside the square icon buttons in the board toolbar.
    render(
      <SegmentedControl
        options={[{ value: 'a', icon: <svg />, ariaLabel: 'Alpha' }, { value: 'b', label: 'Beta' }]}
        value="a"
        onChange={() => {}}
        ariaLabel="Test"
      />,
    )
    const iconOnly = screen.getByRole('radio', { name: 'Alpha' }).getAttribute('class')
    expect(iconOnly).toContain('aspect-square')
    expect(iconOnly).not.toMatch(/(^|\s)px-3(\s|$)/)

    const labelled = screen.getByRole('radio', { name: 'Beta' }).getAttribute('class')
    expect(labelled).toMatch(/(^|\s)px-3(\s|$)/)
    expect(labelled).not.toContain('aspect-square')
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
