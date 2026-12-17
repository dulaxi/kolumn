import { useEffect, useState } from 'react'

// The time now, as a number, refreshed every `intervalMs` and at once when the
// tab comes back into view (a hidden tab's timers are throttled). For labels
// that age on their own — "Quiet for 14 min", "Done 2h ago" — so they move
// while the person watches, not only when something else re-renders.
// A null interval turns the tick off (the value holds), so a component can
// tick only while it needs to — the agent card's live clock does.
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!intervalMs) return undefined
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, intervalMs)
    const onVisible = () => { if (!document.hidden) tick() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [intervalMs])
  return now
}
