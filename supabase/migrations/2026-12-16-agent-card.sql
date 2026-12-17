-- Agent card (2026-12-16; docs/superpowers/specs/2026-12-16-agent-card-design.md).
-- Card fields the agent fills (kind, estimate, tests, files, links, outcome,
-- blocked, failed), time-in-doing kept by a trigger, session states paused and
-- error, and a failed-card count beside the needs-you count. Additive only,
-- except the widened sessions status check and the recount function.

-- ------------------------------------------------------------
-- cards
-- ------------------------------------------------------------
alter table public.cards
  add column if not exists agent_kind text
    check (agent_kind in ('code', 'bug', 'design', 'tests', 'docs', 'research', 'config', 'deploy')),
  add column if not exists agent_estimate_min int
    check (agent_estimate_min between 1 and 10080),
  -- When the card last entered the doing column; null while it is elsewhere.
  add column if not exists agent_doing_since timestamptz,
  -- Seconds already spent in doing, summed over every stay (agent_card_timing).
  add column if not exists agent_work_seconds int not null default 0,
  -- { passed, failed, failing: [name] }; null = no tests ran.
  add column if not exists agent_tests jsonb,
  -- [{ path, added, removed }], replaced whole.
  add column if not exists agent_files jsonb,
  -- { pr: { number, url, state }, commit: { sha, url, at } }, either optional.
  add column if not exists agent_links jsonb,
  add column if not exists agent_outcome text
    check (char_length(agent_outcome) <= 1000),
  add column if not exists agent_blocked text
    check (char_length(agent_blocked) <= 280),
  -- Set = the red failed ring.
  add column if not exists agent_failed text
    check (char_length(agent_failed) <= 1000),
  add column if not exists agent_needs_you_kind text not null default 'question'
    check (agent_needs_you_kind in ('question', 'review'));

-- ------------------------------------------------------------
-- agent_sessions: paused and error states
-- ------------------------------------------------------------
alter table public.agent_sessions
  drop constraint if exists agent_sessions_status_check;
alter table public.agent_sessions
  add constraint agent_sessions_status_check
    check (status in ('working', 'done', 'stopped', 'paused', 'error'));

alter table public.agent_sessions
  add column if not exists resumes_at timestamptz,
  add column if not exists status_reason text
    check (char_length(status_reason) <= 280),
  -- The card being worked on now; set by the edge function on update_card.
  add column if not exists current_card_id uuid
    references public.cards(id) on delete set null,
  -- Cards with agent_failed set on this session's non-archived boards; kept
  -- by agent_recount_needs_you().
  add column if not exists failed_count int not null default 0;

create index if not exists agent_sessions_current_card_id
  on public.agent_sessions (current_card_id);

-- ------------------------------------------------------------
-- Time in doing
-- ------------------------------------------------------------
-- On a session board (boards.agent_session_id set), a card moving into the
-- doing-role column starts its clock; moving out adds the stay to
-- agent_work_seconds and stops it. security definer so it behaves the same for
-- the service-role edge function and for a user dragging the card (columns
-- RLS never gets a say).
create or replace function public.agent_card_timing()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_old_role text;
  v_new_role text;
begin
  if not exists (
    select 1 from public.boards b
     where b.id = new.board_id
       and b.agent_session_id is not null
  ) then
    return new;
  end if;

  select c.agent_role into v_new_role from public.columns c where c.id = new.column_id;

  -- A card created straight into doing starts its clock (no old row to read).
  if tg_op = 'INSERT' then
    if v_new_role is not distinct from 'doing' then
      new.agent_doing_since := now();
    end if;
    return new;
  end if;

  select c.agent_role into v_old_role from public.columns c where c.id = old.column_id;

  if v_new_role is not distinct from 'doing' and v_old_role is distinct from 'doing' then
    new.agent_doing_since := now();
  elsif v_old_role is not distinct from 'doing' and v_new_role is distinct from 'doing' then
    if old.agent_doing_since is not null then
      new.agent_work_seconds := new.agent_work_seconds
        + greatest(0, extract(epoch from now() - old.agent_doing_since)::int);
    end if;
    new.agent_doing_since := null;
  end if;

  return new;
end;
$function$;

revoke all on function public.agent_card_timing() from public, anon, authenticated;

create or replace trigger agent_card_timing
  before update of column_id on public.cards
  for each row
  when (old.column_id is distinct from new.column_id)
  execute function public.agent_card_timing();

create or replace trigger agent_card_timing_insert
  before insert on public.cards
  for each row
  execute function public.agent_card_timing();

-- ------------------------------------------------------------
-- Recount: failed_count beside needs_you_count
-- ------------------------------------------------------------
-- Body is 2026-12-15-agent-sessions-recount-lock.sql plus failed_count.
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

  -- Lock the session rows first, in id order (a board moving between two
  -- sessions can't deadlock). The count below is a separate statement, so
  -- under READ COMMITTED it takes a fresh snapshot after the lock is granted
  -- and sees cards committed by whoever held it. Counting inside the locking
  -- UPDATE would reuse its pre-lock snapshot and lose concurrent flags.
  perform 1
     from public.agent_sessions
    where id = any (v_sessions)
    order by id
      for update;

  update public.agent_sessions s
     set needs_you_count = n.cnt,
         failed_count = n.failed
    from (
      select s2.id,
             (select count(*)::int
                from public.cards c
                join public.boards b on b.id = c.board_id
               where b.agent_session_id = s2.id
                 and b.owner_id = s2.user_id
                 and b.archived_at is null
                 and c.archived = false
                 and c.agent_needs_you is not null) as cnt,
             (select count(*)::int
                from public.cards c
                join public.boards b on b.id = c.board_id
               where b.agent_session_id = s2.id
                 and b.owner_id = s2.user_id
                 and b.archived_at is null
                 and c.archived = false
                 and c.agent_failed is not null) as failed
        from public.agent_sessions s2
       where s2.id = any (v_sessions)
    ) n
   where s.id = n.id
     and (s.needs_you_count <> n.cnt or s.failed_count <> n.failed);

  return null;
end;
$function$;

revoke all on function public.agent_recount_needs_you() from public, anon, authenticated;

create or replace trigger agent_recount_needs_you_card_insert
  after insert on public.cards
  for each row
  when (new.agent_needs_you is not null or new.agent_failed is not null)
  execute function public.agent_recount_needs_you();

create or replace trigger agent_recount_needs_you_card_delete
  after delete on public.cards
  for each row
  when (old.agent_needs_you is not null or old.agent_failed is not null)
  execute function public.agent_recount_needs_you();

create or replace trigger agent_recount_needs_you_card_update
  after update of agent_needs_you, agent_failed, board_id, archived on public.cards
  for each row
  when (
    old.agent_needs_you is distinct from new.agent_needs_you
    or old.agent_failed is distinct from new.agent_failed
    or (
      (new.agent_needs_you is not null or new.agent_failed is not null)
      and (
        old.board_id is distinct from new.board_id
        or old.archived is distinct from new.archived
      )
    )
  )
  execute function public.agent_recount_needs_you();
