import { useEffect, useRef, useState } from 'react'
import { Shuffle } from '@phosphor-icons/react'
import { useAuthStore } from '../../store/authStore'
import { useProfilePictureStore } from '../../store/profilePictureStore'
import { rollPicture } from '../../lib/profilePicture'
import { drawsInColour } from '../ui/profilePicture/drawsInColour'
import ProfilePicture from '../ui/ProfilePicture'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import SettingsRow from './SettingsRow'

const MAX_EARLIER = 8
const key = (p) => `${p.style}-${p.seed}-${p.colour}`

// Your picture, and the last few you rolled past. The strip lives only for
// this visit: a reload starts it empty, the saved picture is what persists.
export default function PictureRow() {
  const picture = useProfilePictureStore((s) => s.picture)
  const loaded = useProfilePictureStore((s) => s.loaded)
  const setPicture = useProfilePictureStore((s) => s.setPicture)
  const ensurePicture = useProfilePictureStore((s) => s.ensurePicture)
  const displayName = useAuthStore((s) => s.profile?.display_name)
  const [strip, setStrip] = useState([])
  // The strip is updated at once so Shuffle feels instant. If the save then
  // fails the store puts the old picture back, so the strip must go back too.
  // Rapid clicks share one save (and one result), so we remember the strip as
  // it was before the first click still waiting and restore that.
  const stripRef = useRef([])
  const base = useRef(null)
  const waiting = useRef(0)

  // Cached once loaded; after a failed load this is the retry.
  useEffect(() => { ensurePicture() }, [ensurePicture])

  const commit = (next) => { stripRef.current = next; setStrip(next) }

  const save = async (next, nextStrip) => {
    if (waiting.current === 0) base.current = stripRef.current
    waiting.current += 1
    commit(nextStrip)
    let ok = false
    try {
      ;({ ok } = (await setPicture(next)) || {})
    } catch {
      ok = false
    }
    waiting.current -= 1
    if (waiting.current === 0) {
      if (!ok) commit(base.current)
      base.current = null
    }
  }

  // A stored row the app can't draw loads as no picture: Shuffle replaces it.
  const shuffle = () => {
    if (!loaded) return
    save(
      rollPicture({ current: picture ?? undefined, displayName, isAcceptable: drawsInColour }),
      [...(picture ? [picture] : []), ...stripRef.current].slice(0, MAX_EARLIER),
    )
  }

  // By picture, not position: the strip on screen is filtered, stripRef isn't.
  const pickEarlier = (chosen) => {
    if (!picture) return
    save(chosen, [picture, ...stripRef.current.filter((p) => key(p) !== key(chosen))])
  }

  // Never show the current picture in its own history, nor a repeat.
  const seen = new Set(picture ? [key(picture)] : [])
  const earlier = strip.filter((p) => !seen.has(key(p)) && seen.add(key(p)))

  return (
    <>
      <SettingsRow title="Picture" description="Only you see this.">
        <div className="flex items-center gap-2">
          {picture ? <ProfilePicture picture={picture} size={40} /> : <Skeleton variant="circle" width={40} height={40} />}
          <Button variant="secondary" size="sm" onClick={shuffle} disabled={!loaded}>
            <Shuffle />Shuffle
          </Button>
        </div>
      </SettingsRow>
      {earlier.length > 0 && (
        <div className="flex items-center justify-end gap-2 pb-3">
          <span className="text-footnote text-[var(--text-secondary)]" aria-hidden="true">Earlier</span>
          <div role="group" aria-label="Earlier" className="flex items-center gap-2">
          {earlier.map((p, i) => (
            <button
              key={key(p)}
              type="button"
              aria-label="Use this earlier picture"
              onClick={() => pickEarlier(p)}
              className="cursor-pointer rounded-full"
              style={{ opacity: 1 - i * 0.1 }}
            >
              <ProfilePicture picture={p} size={24} />
            </button>
          ))}
          </div>
        </div>
      )}
    </>
  )
}
