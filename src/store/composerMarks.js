import { create } from 'zustand'

// The rings on cards while the composer talks about them: 'preview' (a dashed
// border: this would change), 'working' (the agent is on it), 'answer' (the
// reply is about it). Not persisted — a mark is a moment, not data.
export const useComposerMarks = create((set) => ({
  marks: {},
  setMarks: (ids, mark) =>
    set((s) => {
      const marks = { ...s.marks }
      for (const id of ids) marks[id] = mark
      return { marks }
    }),
  // With a mark: drops only that kind. Without: drops them all.
  clearMarks: (mark) =>
    set((s) => {
      const entries = Object.entries(s.marks)
      const kept = mark ? entries.filter(([, m]) => m !== mark) : []
      return kept.length === entries.length ? s : { marks: Object.fromEntries(kept) }
    }),
}))

// One card's mark. Selecting `s.marks[cardId]` keeps the subscription per
// card: a change to another card's mark never re-renders this one.
export const useCardMark = (cardId) => useComposerMarks((s) => s.marks[cardId])
