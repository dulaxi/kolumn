// What pressed: 'mouse', 'touch' or 'pen'. Decided per event, not by the
// `(pointer: coarse)` media query, which only describes the primary pointer
// (an iPad with a trackpad, a touch laptop). A click is a PointerEvent in
// current browsers and carries its own pointerType; where it isn't (older
// Safari, synthetic clicks), fall back to the last pointerdown anywhere.

let lastPointerType = null

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => { lastPointerType = e.pointerType }, { capture: true, passive: true })
}

export function pointerTypeOf(e) {
  const native = e?.nativeEvent ?? e
  // A keyboard-made click is a PointerEvent with pointerType '': no pointer.
  if (native && typeof native.pointerType === 'string') return native.pointerType || null
  return lastPointerType
}

export const isTouchEvent = (e) => pointerTypeOf(e) === 'touch'
