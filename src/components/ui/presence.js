import { useEffect, useState } from 'react'
import { MODAL_EXIT_MS } from '../../constants/motion'

// Keeps a dialog mounted through its close animation (claude.ai's dialog
// closes over 200ms; animation audit, 2026-12-14). A dialog that a parent
// mounts only while some value is set — `{confirmId && <ConfirmModal …/>}` —
// is gone on the frame the value clears, so its exit never plays. Wrap it
// instead:
//
//   <Presence value={confirmId}>
//     {(id, open) => <ConfirmModal open={open} title={titleFor(id)} … />}
//   </Presence>
//
// While `value` is truthy the child renders with it and `open` true. When it
// clears, the child keeps the LAST value (so a "Delete <name>?" doesn't go
// blank mid-fade) with `open` false for MODAL_EXIT_MS, then unmounts. Build
// every prop from the callback's value, not from parent state that has
// already been cleared.
export default function Presence({ value, children }) {
  const open = Boolean(value)
  const [kept, setKept] = useState(open ? value : null)
  if (open && value !== kept) setKept(value)

  useEffect(() => {
    if (open || kept === null) return
    const t = setTimeout(() => setKept(null), MODAL_EXIT_MS)
    return () => clearTimeout(t)
  }, [open, kept])

  if (!open && kept === null) return null
  return children(open ? value : kept, open)
}
