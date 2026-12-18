import { memo } from 'react'
import { cn } from '../../utils/cn'
import { colourByName } from './profilePicture/colours'
import { styleById } from './profilePicture/styles'

// A person's picture: a seeded drawing on a soft colour wash, in a circle.
// `picture` is { style, seed, colour }; one the app can't draw renders
// nothing, so the caller can fall back to initials. Needs <InkDefs /> once
// on the page for the hand-made line filters. Memoised: callers pass the
// store's picture object, which only changes on a save.
export default memo(function ProfilePicture({ picture, size = 24, ringed = false, ringColor = 'ring-[var(--surface-card)]', className }) {
  const style = picture ? styleById(picture.style) : undefined
  const colour = picture ? colourByName(picture.colour) : undefined
  if (!style || !colour) return null
  const Draw = style.draw
  return (
    <span
      className={cn('shrink-0 inline-flex items-center justify-center rounded-full overflow-hidden', ringed && `ring-2 ${ringColor}`, className)}
      style={{ width: size, height: size, background: colour.bg, color: 'var(--text-primary)', '--av-bg': colour.bg }}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" overflow="visible" className={style.inset ? 'size-[80%]' : 'size-full'} aria-hidden="true">
        <Draw n={picture.seed} colour={colour} />
      </svg>
    </span>
  )
})
