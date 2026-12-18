import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { bearerKey, hashAgentKey } from "./auth.ts"

const KEY = "kol_" + "A".repeat(43)
const req = (auth?: string) => new Request("https://x.test", { headers: auth ? { Authorization: auth } : {} })

Deno.test("hashAgentKey matches the app side", async () => {
  assertEquals(await hashAgentKey("kol_test"), "7f97a7d3dc9c72772558c944822d7e0eb113bb2a3f37d9e7a5206566ae9d385f")
})

Deno.test("bearerKey accepts only a well-formed key", () => {
  assertEquals(bearerKey(req()), null)
  assertEquals(bearerKey(req(`Basic ${KEY}`)), null)
  assertEquals(bearerKey(req("Bearer abc")), null)
  assertEquals(bearerKey(req(`Bearer ${KEY}`)), KEY)
})
