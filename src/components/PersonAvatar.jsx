import Avatar from './ui/Avatar'
import ProfilePicture from './ui/ProfilePicture'
import { useAuthStore } from '../store/authStore'
import { useProfilePictureStore } from '../store/profilePictureStore'
import { isPicture } from '../lib/profilePicture'
import { isSelf } from '../utils/isSelf'

// Avatar's sizes in px, so the picture is the same circle.
const PX = { xs: 16, sm: 20, md: 24, lg: 32 }

// A person's circle: you see your own picture, everyone else (and you,
// until your picture loads or if it can't be drawn) sees initials.
export default function PersonAvatar({ name, id = null, size = 'sm', ringed = false, ringColor, className }) {
  const me = useAuthStore((s) => isSelf({ id, name }, s.profile))
  const picture = useProfilePictureStore((s) => (me ? s.picture : null))
  const ring = ringColor ? { ringColor } : {}
  if (me && isPicture(picture)) {
    return <ProfilePicture picture={picture} size={PX[size] || PX.sm} ringed={ringed} className={className} {...ring} />
  }
  return <Avatar name={name} size={size} ringed={ringed} className={className} {...ring} />
}
