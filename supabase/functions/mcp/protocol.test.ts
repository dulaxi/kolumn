import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { handleRpc, SERVER_INFO, SUPPORTED_VERSIONS, type ToolDef } from "./protocol.ts"

const tools: ToolDef[] = [{ name: "t", description: "d", inputSchema: { type: "object" } }]
const call = async (_n: string, _a: unknown) => ({ text: "ok", isError: false })
// deno-lint-ignore no-explicit-any
const rpc = (msg: unknown, c = call): Promise<any> => handleRpc(msg, tools, c)

Deno.test("initialize echoes a supported version", async () => {
  const r = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } })
  assertEquals(r.jsonrpc, "2.0")
  assertEquals(r.id, 1)
  assertEquals(r.result.protocolVersion, "2025-06-18")
  assertEquals(r.result.capabilities, { tools: {} })
  assertEquals(r.result.serverInfo, SERVER_INFO)
  assertEquals(typeof r.result.instructions, "string")
})

Deno.test("initialize with an unknown version falls back to the first supported", async () => {
  const r = await rpc({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } })
  assertEquals(r.result.protocolVersion, SUPPORTED_VERSIONS[0])
})

Deno.test("notifications return null", async () => {
  assertEquals(await rpc({ jsonrpc: "2.0", method: "notifications/initialized" }), null)
})

Deno.test("ping", async () => {
  assertEquals(await rpc({ jsonrpc: "2.0", id: 3, method: "ping" }), { jsonrpc: "2.0", id: 3, result: {} })
})

Deno.test("tools/list", async () => {
  const r = await rpc({ jsonrpc: "2.0", id: 4, method: "tools/list" })
  assertEquals(r.result.tools, tools)
})

Deno.test("tools/call wraps text and copies isError", async () => {
  const r = await rpc({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "t", arguments: {} } },
    async () => ({ text: "bad", isError: true }))
  assertEquals(r.result.content, [{ type: "text", text: "bad" }])
  assertEquals(r.result.isError, true)
})

Deno.test("tools/call that throws does not leak", async () => {
  const r = await rpc({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "t" } },
    async () => { throw new Error("secret stack") })
  assertEquals(r.result.isError, true)
  assertEquals(r.result.content, [{ type: "text", text: "Something went wrong in Kolumn. Try again." }])
})

Deno.test("errors", async () => {
  assertEquals((await rpc({ jsonrpc: "2.0", id: 7, method: "nope" })).error.code, -32601)
  assertEquals((await rpc("x")).error.code, -32600)
  assertEquals((await rpc({ id: 8, method: "ping" })).error.code, -32600)
  assertEquals((await rpc({ jsonrpc: "2.0", id: 9, method: "tools/call", params: {} })).error.code, -32602)
})
