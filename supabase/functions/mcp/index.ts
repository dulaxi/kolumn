// Edge function: POST /functions/v1/mcp — Kolumn's MCP endpoint for AI agents
// (Streamable HTTP, stateless, JSON replies only).
//
// Identity comes ONLY from the personal key (`Authorization: Bearer kol_…`),
// checked through agent_use_key (service role). verify_jwt is off: the key is
// the credential.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { bearerKey, hashAgentKey } from "./auth.ts"
import { makeCallTool } from "./handlers.ts"
import { handleRpc } from "./protocol.ts"
import { TOOLS } from "./tools.ts"

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, mcp-protocol-version, mcp-session-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

function reply(status: number, body: unknown, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json", ...extra },
  })
}

const rpcError = (status: number, code: number, message: string, extra: Record<string, string> = {}) =>
  reply(status, { jsonrpc: "2.0", id: null, error: { code, message } }, extra)

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS })
  if (req.method !== "POST") {
    return new Response(null, { status: 405, headers: { ...CORS_HEADERS, Allow: "POST, OPTIONS" } })
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (!supabaseUrl || !serviceKey) {
    console.error("mcp: missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY")
    return rpcError(500, -32603, "Kolumn is misconfigured.")
  }
  const admin = createClient(supabaseUrl, serviceKey)

  const unauthorized = () =>
    rpcError(401, -32001, "Missing or invalid Kolumn key.", { "WWW-Authenticate": 'Bearer realm="kolumn"' })

  const key = bearerKey(req)
  if (!key) return unauthorized()

  const { data, error } = await admin.rpc("agent_use_key", { p_hash: await hashAgentKey(key) })
  if (error) {
    console.error("mcp: agent_use_key failed:", error.message)
    return rpcError(500, -32603, "Something went wrong in Kolumn. Try again.")
  }
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return unauthorized()
  if (row.limited) return rpcError(429, -32002, "Too many requests. Slow down.", { "Retry-After": "60" })

  let msg: unknown
  try {
    msg = await req.json()
  } catch {
    return rpcError(400, -32700, "Parse error")
  }

  try {
    const out = await handleRpc(msg, TOOLS, makeCallTool(admin, { userId: row.user_id, keyId: row.key_id }))
    if (out === null) return new Response(null, { status: 202, headers: CORS_HEADERS })
    return reply(200, out)
  } catch (e) {
    console.error("mcp: unhandled:", e)
    return rpcError(500, -32603, "Something went wrong in Kolumn. Try again.")
  }
})
