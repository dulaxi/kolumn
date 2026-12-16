-- Agent sessions: lock before recounting needs-you (2026-12-15, follow-up to
-- 2026-12-15-agent-sessions-guard.sql). The recount computed the count inside
-- the UPDATE that wrote it; two transactions flagging cards on one session
-- could serialise on the row lock while the second still counted from a
-- snapshot that missed the first's card. Now the rows are locked first and
-- counted in a following statement. create or replace function only.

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
