import { createContext, useContext, useLayoutEffect, useRef, useEffect } from 'react'

// A column's actions (add a task, rename, WIP limit, delete) live in Column,
// next to the state they change. On a phone the column has no heading row:
// its menu opens from the selected tab in BoardView's tab row instead
// (owner pick B, 2026-12-13). Columns register their actions here so the tab
// row can call them without lifting every dialog out of Column.
export const ColumnActions = createContext(null)

export function useColumnActionsRegistry() {
  const ref = useRef(null)
  if (!ref.current) ref.current = new Map()
  return ref.current
}

// `actions` is { add, rename, wip, remove }; the latest functions are always
// the ones called, without re-registering on every render.
export function useRegisterColumnActions(columnId, actions) {
  const registry = useContext(ColumnActions)
  const latest = useRef(actions)
  useLayoutEffect(() => {
    latest.current = actions
  })
  useEffect(() => {
    if (!registry) return undefined
    const entry = { call: (name) => latest.current[name]?.() }
    registry.set(columnId, entry)
    return () => {
      if (registry.get(columnId) === entry) registry.delete(columnId)
    }
  }, [registry, columnId])
}
