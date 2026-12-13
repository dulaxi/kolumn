// The app's one polite live region (audit A19) for results that have no
// toast: search result counts, board filter counts. Screen readers read
// what is written into it; nothing shows on screen (`sr-only`).
//
// It lives on <body>, outside #root, on purpose: an open Modal makes #root
// inert and aria-hidden, which would silence a region inside it — and the
// search dialog is a modal. Toasts keep their own region (App.jsx's
// Toaster); dnd-kit's drag announcements keep theirs (DndContext).
//
// mountAnnouncer() runs once from AppLayout so the region exists before
// the first message (a region created together with its text is often
// not read). announce() clears it and writes after a beat, so the same
// message twice in a row is read twice.

const ID = 'kolumn-announcer'
const WRITE_DELAY_MS = 50
let timer = null

export function mountAnnouncer() {
  if (typeof document === 'undefined') return null
  let node = document.getElementById(ID)
  if (!node) {
    node = document.createElement('div')
    node.id = ID
    node.setAttribute('role', 'status')
    node.setAttribute('aria-live', 'polite')
    node.setAttribute('aria-atomic', 'true')
    node.className = 'sr-only'
    document.body.appendChild(node)
  }
  return node
}

export function announce(message) {
  const node = mountAnnouncer()
  if (!node) return
  clearTimeout(timer)
  node.textContent = ''
  timer = setTimeout(() => { node.textContent = message || '' }, WRITE_DELAY_MS)
}
