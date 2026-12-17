import { useState } from 'react'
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

// Your picture, and the last few you rolled past. The strip lives only for
// this visit: a reload starts it empty, the saved picture is what persists.
export default function PictureRow() {
  const picture = useProfilePictureStore((s) => s.picture)
  const loaded = useProfilePictureStore((s) => s.loaded)
  const setPicture = useProfilePictureStore((s) => s.setPicture)
  const displayName = useAuthStore((s) => s.profile?.display_name)
  const [earlier, setEarlier] = useState([])

  const shuffle = () => {
    if (!picture) return
    setEarlier((list) => [picture, ...list].slice(0, MAX_EARLIER))
    setPicture(rollPicture({ current: picture, displayName, isAcceptable: drawsInColour }))
  }

  const pickEarlier = (index) => {
    if (!picture) return
    const chosen = earlier[index]
    setEarlier((list) => [picture, ...list.filter((_, i) => i !== index)])
    setPicture(chosen)
  }

  return (
    <>
      <SettingsRow title="Picture" description="Only you see this.">
        <div className="flex items-center gap-2">
          {picture ? <ProfilePicture picture={picture} size={40} /> : <Skeleton variant="circle" width={40} height={40} />}
          <Button variant="secondary" size="sm" onClick={shuffle} disabled={!picture || !loaded}>
            <Shuffle />Shuffle
          </Button>
        </div>
      </SettingsRow>
      {earlier.length > 0 && (
        <div className="flex items-center justify-end gap-2 pb-3">
          <span className="text-footnote text-[var(--text-secondary)]">Earlier</span>
          {earlier.map((p, i) => (
            <button
              key={`${p.style}-${p.seed}-${p.colour}`}
              type="button"
              aria-label="Use this earlier picture"
              onClick={() => pickEarlier(i)}
              className="cursor-pointer rounded-full"
              style={{ opacity: 1 - i * 0.1 }}
            >
              <ProfilePicture picture={p} size={24} />
            </button>
          ))}
        </div>
      )}
    </>
  )
}
