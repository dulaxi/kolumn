-- Agent sessions (2026-12-15; docs/superpowers/specs/2026-12-15-agent-sessions-design.md).
-- AI agents (Claude Code, Codex, ...) connect over MCP with a personal key and
-- keep a session board updated. Additive only.
--
-- "Waiting" is not a stored status: a session is waiting when
-- needs_you_count > 0 or waiting_for is not null.

-- ------------------------------------------------------------
-- agent_keys: personal keys. Only the hash is stored; the edge function
-- checks a key through agent_use_key (service role).
-- ------------------------------------------------------------
create table public.agent_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  prefix text not null,
  secret_hash text not null unique,
  created_at timestamptz default now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  -- Rate window for agent_use_key (120 calls a minute).
  window_started_at timestamptz,
  window_count int not null default 0
);

create index if not exists agent_keys_user_id on public.agent_keys (user_id);

alter table public.agent_keys enable row level security;

create policy "agent_keys_select" on public.agent_keys
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "agent_keys_insert" on public.agent_keys
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "agent_keys_update" on public.agent_keys
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "agent_keys_delete" on public.agent_keys
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ------------------------------------------------------------
-- agent_sessions: one per agent run. Rows are created by the edge function
-- (service role), so there is no insert policy.
-- ------------------------------------------------------------
create table public.agent_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key_id uuid references public.agent_keys(id) on delete set null,
  tool text not null default 'other'
    check (tool in ('claude-code', 'codex', 'chatgpt', 'other')),
  title text not null check (char_length(title) between 1 and 200),
  status text not null default 'working'
    check (status in ('working', 'done', 'stopped')),
  now_doing text check (char_length(now_doing) <= 280),
  waiting_for text check (char_length(waiting_for) <= 1000),
  -- Cards with agent_needs_you set on this session's non-archived boards;
  -- kept by agent_recount_needs_you().
  needs_you_count int not null default 0,
  project_id uuid references public.projects(id) on delete set null,
  started_at timestamptz default now(),
  updated_at timestamptz default now(),
  ended_at timestamptz
);

create index if not exists agent_sessions_user_recency
  on public.agent_sessions (user_id, updated_at desc);
create index if not exists agent_sessions_key_id on public.agent_sessions (key_id);
create index if not exists agent_sessions_project_id on public.agent_sessions (project_id);

alter table public.agent_sessions enable row level security;

create policy "agent_sessions_select" on public.agent_sessions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "agent_sessions_update" on public.agent_sessions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "agent_sessions_delete" on public.agent_sessions
  for delete to authenticated
  using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.agent_sessions;

-- ------------------------------------------------------------
-- Board, column and card fields
-- ------------------------------------------------------------
-- Set = the board was created by this session.
alter table public.boards
  add column if not exists agent_session_id uuid
    references public.agent_sessions(id) on delete set null;

create index if not exists boards_agent_session_id on public.boards (agent_session_id);

-- A session board's three columns; renames and reorders keep it.
alter table public.columns
  add column if not exists agent_role text
    check (agent_role in ('todo', 'doing', 'done'));

-- The card's live "now doing" line.
alter table public.cards
  add column if not exists agent_note text
    check (char_length(agent_note) <= 280);

-- What the agent needs from you on this card. Set = highlighted.
alter table public.cards
  add column if not exists agent_needs_you text
    check (char_length(agent_needs_you) <= 1000);

-- ------------------------------------------------------------
-- needs_you_count upkeep
-- ------------------------------------------------------------
-- Recounts the session(s) touched by a card or board change. A card on a
-- board with no session does nothing. Only writes when the count changed, so
-- realtime sees no empty updates.
create or replace function public.agent_recount_needs_you()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_old_board uuid;
  v_new_board uuid;
  v_sessions uuid[];
begin
  if tg_table_name = 'cards' then
    if tg_op in ('UPDATE', 'DELETE') then
      v_old_board := old.board_id;
    end if;
    if tg_op in ('INSERT', 'UPDATE') then
      v_new_board := new.board_id;
    end if;

    select array_agg(distinct b.agent_session_id) into v_sessions
      from public.boards b
      where b.id in (v_old_board, v_new_board)
        and b.agent_session_id is not null;
  else
    -- boards: the old and the new session (a board can move between them).
    if tg_op in ('UPDATE', 'DELETE') then
      v_sessions := array_append(v_sessions, old.agent_session_id);
    end if;
    if tg_op = 'UPDATE' then
      v_sessions := array_append(v_sessions, new.agent_session_id);
    end if;
  end if;

  if v_sessions is null then
    return null;
  end if;

  update public.agent_sessions s
     set needs_you_count = n.cnt
    from (
      select s2.id,
             (select count(*)::int
                from public.cards c
                join public.boards b on b.id = c.board_id
               where b.agent_session_id = s2.id
                 and b.archived_at is null
                 and c.agent_needs_you is not null) as cnt
        from public.agent_sessions s2
       where s2.id = any (v_sessions)
    ) n
   where s.id = n.id
     and s.needs_you_count <> n.cnt;

  return null;
end;
$function$;

revoke all on function public.agent_recount_needs_you() from public, anon, authenticated;

create trigger agent_recount_needs_you_card_insert
  after insert on public.cards
  for each row
  when (new.agent_needs_you is not null)
  execute function public.agent_recount_needs_you();

create trigger agent_recount_needs_you_card_delete
  after delete on public.cards
  for each row
  when (old.agent_needs_you is not null)
  execute function public.agent_recount_needs_you();

create trigger agent_recount_needs_you_card_update
  after update of agent_needs_you, board_id on public.cards
  for each row
  when (
    old.agent_needs_you is distinct from new.agent_needs_you
    or (old.board_id is distinct from new.board_id and new.agent_needs_you is not null)
  )
  execute function public.agent_recount_needs_you();

create trigger agent_recount_needs_you_board_update
  after update of archived_at, agent_session_id on public.boards
  for each row
  when (
    (old.agent_session_id is not null or new.agent_session_id is not null)
    and (
      old.archived_at is distinct from new.archived_at
      or old.agent_session_id is distinct from new.agent_session_id
    )
  )
  execute function public.agent_recount_needs_you();

-- Deleting a session board removes its cards; recount what is left.
create trigger agent_recount_needs_you_board_delete
  after delete on public.boards
  for each row
  when (old.agent_session_id is not null)
  execute function public.agent_recount_needs_you();

-- ------------------------------------------------------------
-- Edge-function helpers (service role only)
-- ------------------------------------------------------------
-- Checks a key by its hash and counts the call in a 1-minute window. One
-- UPDATE ... RETURNING, so concurrent calls serialise on the row and each sees
-- its own count. limited = this call made the window's count exceed 120.
-- No row for an unknown or revoked key.
create or replace function public.agent_use_key(p_hash text)
returns table (key_id uuid, user_id uuid, limited boolean)
language sql
security definer
set search_path to ''
as $function$
  update public.agent_keys k
     set window_started_at = case
           when k.window_started_at is null
             or k.window_started_at < now() - interval '1 minute'
           then now() else k.window_started_at end,
         window_count = case
           when k.window_started_at is null
             or k.window_started_at < now() - interval '1 minute'
           then 1 else k.window_count + 1 end,
         last_used_at = now()
   where k.secret_hash = p_hash
     and k.revoked_at is null
  returning k.id, k.user_id, k.window_count > 120;
$function$;

-- Reserves p_count task numbers on a board in one step and returns the first
-- of the block (next_task_number's arithmetic, for a batch of cards).
create or replace function public.agent_next_task_numbers(p_board uuid, p_count int)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  result int;
begin
  if p_count is null or p_count < 1 or p_count > 50 then
    raise exception 'p_count must be between 1 and 50, got %', p_count;
  end if;

  update public.boards
    set next_task_number = next_task_number + p_count
    where id = p_board
    returning next_task_number - p_count into result;

  if result is null then
    raise exception 'board % not found', p_board;
  end if;

  return result;
end;
$function$;

revoke all on function public.agent_use_key(text) from public, anon, authenticated;
grant execute on function public.agent_use_key(text) to service_role;

revoke all on function public.agent_next_task_numbers(uuid, int) from public, anon, authenticated;
grant execute on function public.agent_next_task_numbers(uuid, int) to service_role;
