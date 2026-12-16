-- Agent sessions guard (2026-12-15, follow-up to 2026-12-15-agent-sessions.sql).
-- 1. A board can only belong to a session of its own owner. The boards update
--    policy lets an owner write agent_session_id, and FK checks skip RLS, so
--    without this a board could be pinned to another user's session.
-- 2. The needs-you count skips archived cards.
-- Additive: replaces two functions and one trigger, adds one trigger.

-- ------------------------------------------------------------
-- 1. Session boards share the session's owner
-- ------------------------------------------------------------
create or replace function public.check_board_agent_session()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.agent_session_id is not null and not exists (
    select 1 from public.agent_sessions s
     where s.id = new.agent_session_id
       and s.user_id = new.owner_id
  ) then
    raise exception 'agent session % does not belong to the board owner', new.agent_session_id
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function public.check_board_agent_session() from public, anon, authenticated;

create or replace trigger check_board_agent_session
  before insert or update of agent_session_id, owner_id on public.boards
  for each row
  execute function public.check_board_agent_session();

-- ------------------------------------------------------------
-- 2. Recount: archived cards don't count; boards.owner_id must match the
--    session's user (a second fence behind the trigger above).
-- ------------------------------------------------------------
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
                 and b.owner_id = s2.user_id
                 and b.archived_at is null
                 and c.archived = false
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

create or replace trigger agent_recount_needs_you_card_update
  after update of agent_needs_you, board_id, archived on public.cards
  for each row
  when (
    old.agent_needs_you is distinct from new.agent_needs_you
    or (
      new.agent_needs_you is not null
      and (
        old.board_id is distinct from new.board_id
        or old.archived is distinct from new.archived
      )
    )
  )
  execute function public.agent_recount_needs_you();
