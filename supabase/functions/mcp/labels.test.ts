import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { isPathLabel, labelColor, loadCardLabels, syncCardLabels } from "./labels.ts"

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

// Minimal stand-in: select (eq/is/in), insert, delete (eq).
function fake(tables: Record<string, Row[]>) {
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
        const list = Array.isArray(this.payload) ? this.payload : [this.payload]
        rows.push(...list.map((r) => ({ ...(r as Row) })))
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
