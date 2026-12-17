import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { isPathLabel, labelColor, loadCardLabels, syncCardLabels } from "./labels.ts"

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

// Minimal stand-in: select (eq/is/in), insert, delete (eq). `onInsert(table,
// rows)` may return an error to fail that insert instead.
function fake(tables: Record<string, Row[]>, onInsert?: (t: string, rows: Row[]) => { code: string; message: string } | null) {
  class Q {
    op = "select"
    payload: unknown
    filters: ((r: Row) => boolean)[] = []
    constructor(readonly t: string) {}
    select() {
      return this
    }
    insert(p: unknown) {
      this.op = "insert"
      this.payload = p
      return this
    }
    delete() {
      this.op = "delete"
      return this
    }
    eq(k: string, v: unknown) {
      this.filters.push((r) => r[k] === v)
      return this
    }
    is(k: string, v: unknown) {
      this.filters.push((r) => (r[k] ?? null) === v)
      return this
    }
    in(k: string, vs: unknown[]) {
      this.filters.push((r) => vs.includes(r[k]))
      return this
    }
    then<A, B>(ok: (v: unknown) => A, bad?: (e: unknown) => B) {
      return Promise.resolve().then(() => this.run()).then(ok, bad)
    }
    run() {
      const rows = (tables[this.t] ??= [])
      const match = () => rows.filter((r) => this.filters.every((f) => f(r)))
      if (this.op === "insert") {
        const list = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Row[]
        const error = onInsert?.(this.t, list) ?? null
        if (error) return { data: null, error }
        rows.push(...list.map((r) => ({ ...r })))
        return { data: null, error: null }
      }
      if (this.op === "delete") {
        const hit = match()
        tables[this.t] = rows.filter((r) => !hit.includes(r))
        return { data: null, error: null }
      }
      return { data: match(), error: null }
    }
  }
  return { from: (t: string) => new Q(t) }
}

Deno.test("isPathLabel: a slash or a dot makes a path", () => {
  assertEquals(isPathLabel("src/pricing"), true)
  assertEquals(isPathLabel("index.css"), true)
  assertEquals(isPathLabel("Frontend"), false)
})

Deno.test("labelColor is stable, a palette colour for words, gray for paths", () => {
  assertEquals(labelColor("Frontend"), labelColor("Frontend"))
  assertEquals(labelColor("src/x"), "gray")
  for (const w of ["a", "b", "Frontend", "Backend", "Docs", "Infra", "QA"]) {
    assertEquals(["red", "orange", "yellow", "green", "blue", "purple", "pink"].includes(labelColor(w)), true)
  }
})

Deno.test("syncCardLabels reuses an existing label case-insensitively and adds only the new one as gray", async () => {
  const t: Record<string, Row[]> = {
    labels: [{ id: "L1", board_id: "B", text: "Frontend", color: "blue", archived_at: null }],
    card_labels: [{ card_id: "C", label_id: "OLD" }],
  }
  const out = await syncCardLabels(fake(t) as never, "B", "C", ["frontend", "src/Pricing"])
  assertEquals(out, ["Frontend", "src/Pricing"])
  assertEquals(t.labels.length, 2)
  assertEquals(t.labels[0].color, "blue")
  assertEquals(t.labels[1].text, "src/Pricing")
  assertEquals(t.labels[1].color, "gray")
  assertEquals(t.labels[1].board_id, "B")
  assertEquals(t.card_labels.map((r) => r.label_id).sort(), [t.labels[1].id, "L1"].sort())
  assertEquals(t.card_labels.every((r) => r.card_id === "C"), true)
})

Deno.test("syncCardLabels with an empty list clears the card's labels", async () => {
  const t: Record<string, Row[]> = { labels: [], card_labels: [{ card_id: "C", label_id: "X" }] }
  assertEquals(await syncCardLabels(fake(t) as never, "B", "C", []), [])
  assertEquals(t.card_labels.length, 0)
})

Deno.test("loadCardLabels skips archived labels", async () => {
  const t: Record<string, Row[]> = {
    labels: [{ id: "L1", text: "A", archived_at: null }, { id: "L2", text: "B", archived_at: "x" }],
    card_links: [],
    card_labels: [{ card_id: "C", label_id: "L1" }, { card_id: "C", label_id: "L2" }],
  }
  assertEquals((await loadCardLabels(fake(t) as never, ["C"])).get("C"), ["A"])
})

Deno.test("syncCardLabels: a label another writer just made (unique violation) is re-read and reused, once", async () => {
  const t: Record<string, Row[]> = { labels: [], card_labels: [] }
  let calls = 0
  const onInsert = (table: string) => {
    if (table !== "labels") return null
    calls++
    if (calls > 1) return null
    // Between our read and our insert, someone else made "Frontend".
    t.labels.push({ id: "THEIRS", board_id: "B", text: "Frontend", color: "blue", archived_at: null })
    return { code: "23505", message: "duplicate key value violates unique constraint \"labels_board_text_lower_uq\"" }
  }
  const out = await syncCardLabels(fake(t, onInsert) as never, "B", "C", ["frontend", "Docs"])
  assertEquals(out, ["Frontend", "Docs"])
  assertEquals(t.labels.filter((l) => l.text.toLowerCase() === "frontend").length, 1)
  assertEquals(t.labels.length, 2)
  const docs = t.labels.find((l) => l.text === "Docs")!
  assertEquals(t.card_labels.map((r) => r.label_id).sort(), ["THEIRS", docs.id].sort())
})

Deno.test("syncCardLabels: a second unique violation is an error", async () => {
  const t: Record<string, Row[]> = { labels: [], card_labels: [] }
  const onInsert = (table: string) => table === "labels" ? { code: "23505", message: "duplicate" } : null
  await assertRejects(() => syncCardLabels(fake(t, onInsert) as never, "B", "C", ["Docs"]))
})
