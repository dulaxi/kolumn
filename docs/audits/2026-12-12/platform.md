# Platform audit (security, database, dependencies), 2026-12-12

**S1. increment_chat_usage can bump any user's AI quota.** high. CONFIRMED. DEFERRED: owner said no AI fixes yet (2026-12-12)
- SECURITY DEFINER, executable by anon and authenticated, and it writes chat_usage for the target_user_id it is given. Anyone can exhaust another free user's daily limit.
- The chat edge function calls it with the user's client (tier.ts:86) using the JWT's user id.
- Fix (migration): revoke from anon. Inside the function, refuse when target_user_id <> auth.uid() (unless the role is service_role).

**S2. next_task_number increments any board's counter.** medium. CONFIRMED
- SECURITY DEFINER, executable by anon and authenticated, with no membership check (cardsSlice.js:108, :702 call it).
- Fix: revoke from anon and add `and id in (select public.get_my_board_ids())`.

**S3. 14 other SECURITY DEFINER functions are executable by anon.** low
- They are all guarded by auth.uid() (they return nothing or raise for anon). create_getting_started_board is a trigger function and can't be called over RPC.
- Fix: revoke EXECUTE from anon on all of them (defence in depth).

**S4. Leaked-password protection is off** (Supabase Auth, HaveIBeenPwned). low. This is a dashboard toggle, so the owner has to turn it on.

**S5. RLS on with no policies:** chat_tool_grants and ip_geo_cache. info. These are intended to be service-role only, so this is fine.

**D1. npm audit: 8 high, 1 moderate in production dependencies.** All have fixes available: react-router(-dom) ≤7.18.4, dompurify ≤3.4.18 (XSS), zod <4.6.6, nanoid, ws, compression, brace-expansion, fflate. Fix: `npm audit fix`, then the full test suite and build.

**P1. Unindexed foreign keys:** chat_messages.user_id and notes.user_id. info. 15 indexes have never been used; that's expected while the app has little traffic, so leave them.

Scope note (owner, 2026-12-12): no AI fixes in this pass. Skip the chat edge function, chat usage/quota, the agent loop, the chat UI and the composer's ask path.
