// MCP JSON-RPC dispatcher (Streamable HTTP, stateless). Pure: no HTTP, no database.

export type ToolDef = { name: string; description: string; inputSchema: object }
export type CallTool = (name: string, args: unknown) => Promise<{ text: string; isError?: boolean }>

export const SERVER_INFO = { name: "kolumn", version: "1.0.0" }
export const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"]

const INSTRUCTIONS = "When the user asks you to track work in Kolumn, call start_session first."
const FAILED = "Something went wrong in Kolumn. Try again."

type Id = string | number | null

const ok = (id: Id, result: object) => ({ jsonrpc: "2.0", id, result })
const fail = (id: Id, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } })

export async function handleRpc(msg: unknown, tools: ToolDef[], call: CallTool): Promise<object | null> {
  if (typeof msg !== "object" || msg === null || Array.isArray(msg)) return fail(null, -32600, "Invalid request")
  const m = msg as Record<string, unknown>
  const hasId = "id" in m && m.id !== undefined
  const id = (hasId ? m.id : null) as Id
  if (m.jsonrpc !== "2.0" || typeof m.method !== "string") {
    return fail(id, -32600, "Invalid request")
  }
  if (!hasId) return null // notification

  const params = (typeof m.params === "object" && m.params !== null ? m.params : {}) as Record<string, unknown>

  switch (m.method) {
    case "initialize": {
      const v = params.protocolVersion
      const protocolVersion = typeof v === "string" && SUPPORTED_VERSIONS.includes(v) ? v : SUPPORTED_VERSIONS[0]
      return ok(id, { protocolVersion, capabilities: { tools: {} }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS })
    }
    case "ping":
      return ok(id, {})
    case "tools/list":
      return ok(id, { tools })
    case "tools/call": {
      if (typeof params.name !== "string" || !params.name) return fail(id, -32602, "Invalid params: name is required")
      try {
        const r = await call(params.name, params.arguments)
        return ok(id, { content: [{ type: "text", text: r.text }], isError: r.isError === true })
      } catch {
        return ok(id, { content: [{ type: "text", text: FAILED }], isError: true })
      }
    }
    default:
      return fail(id, -32601, "Method not found")
  }
}
