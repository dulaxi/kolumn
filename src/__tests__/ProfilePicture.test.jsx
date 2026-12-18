import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import ProfilePicture from '../components/ui/ProfilePicture'
import { InkDefs } from '../components/ui/profilePicture/ink'
import { PICTURE_COLOURS } from '../components/ui/profilePicture/colours'
import { PICTURE_STYLES } from '../components/ui/profilePicture/styles'
import { hardcodedColours, renderDark } from './uiDarkTheme'

describe('ProfilePicture', () => {
  for (const style of PICTURE_STYLES) {
    it(`${style.id} draws in every colour at 16 and 40`, () => {
      for (const c of PICTURE_COLOURS) {
        for (const size of [16, 40]) {
          const { container, unmount } = render(<ProfilePicture picture={{ style: style.id, seed: 7, colour: c.name }} size={size} />)
          expect(container.querySelector('svg')).not.toBeNull()
          unmount()
        }
      }
    })
  }

  it('is memoised, so a parent re-render with the same picture skips the drawing', () => {
    expect(ProfilePicture.$$typeof).toBe(Symbol.for('react.memo'))
  })

  it('sets width and height from size', () => {
    const { container } = render(<ProfilePicture picture={{ style: '1d', seed: 3, colour: 'Lime' }} size={32} />)
    const el = container.firstChild
    expect(el.style.width).toBe('32px')
    expect(el.style.height).toBe('32px')
    expect(el.className).toContain('rounded-full')
  })

  it('insets the drawing only for inset styles', () => {
    const inset = render(<ProfilePicture picture={{ style: '1d', seed: 3, colour: 'Lime' }} />)
    expect(inset.container.querySelector('svg').getAttribute('class')).toContain('size-[80%]')
    const full = render(<ProfilePicture picture={{ style: '4a', seed: 3, colour: 'Lime' }} />)
    expect(full.container.querySelector('svg').getAttribute('class')).toContain('size-full')
  })

  it('renders nothing for an unknown style, colour or missing picture', () => {
    for (const picture of [{ style: 'nope', seed: 1, colour: 'Lime' }, { style: '1d', seed: 1, colour: 'Teal' }, null, undefined]) {
      const { container, unmount } = render(<ProfilePicture picture={picture} />)
      expect(container.firstChild).toBeNull()
      unmount()
    }
  })

  it('carries no hardcoded colour in the dark theme', () => {
    const { theme } = renderDark(
      <>
        <InkDefs />
        {PICTURE_STYLES.map((s) => <ProfilePicture key={s.id} picture={{ style: s.id, seed: 5, colour: 'Honey' }} ringed />)}
      </>,
    )
    expect(hardcodedColours(theme)).toEqual([])
  })
})
