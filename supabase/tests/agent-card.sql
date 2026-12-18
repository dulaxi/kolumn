-- Self-checking script for 2026-12-16-agent-card.sql. Run it against a project
-- that has the migration (psql -v ON_ERROR_STOP=1 -f, or execute_sql). Any
-- failed assert raises and aborts; it always ends in rollback, so nothing stays.
begin;

do $$
declare
  v_user uuid := gen_random_uuid();
  v_session uuid := gen_random_uuid();
  v_board uuid := gen_random_uuid();
  v_plain uuid := gen_random_uuid();
  v_todo uuid := gen_random_uuid();
  v_doing uuid := gen_random_uuid();
  v_done uuid := gen_random_uuid();
  v_ptodo uuid := gen_random_uuid();
  v_pdoing uuid := gen_random_uuid();
  v_card uuid := gen_random_uuid();
  v_pcard uuid := gen_random_uuid();
  v_icard uuid := gen_random_uuid();
  r record;
  v_n int;
begin
  insert into auth.users (id, email) values (v_user, v_user || '@agent-card.test');
  insert into public.agent_sessions (id, user_id, title) values (v_session, v_user, 'check');
  insert into public.boards (id, name, owner_id, agent_session_id) values (v_board, 'session', v_user, v_session);
  insert into public.boards (id, name, owner_id) values (v_plain, 'plain', v_user);

  insert into public.columns (id, board_id, title, position, agent_role) values
    (v_todo, v_board, 'To do', 0, 'todo'),
    (v_doing, v_board, 'In progress', 1, 'doing'),
    (v_done, v_board, 'Done', 2, 'done');
  -- The plain board's columns carry roles too: the trigger must key on the
  -- board having a session, not on the column role alone.
  insert into public.columns (id, board_id, title, position, agent_role) values
    (v_ptodo, v_plain, 'To do', 0, 'todo'),
    (v_pdoing, v_plain, 'In progress', 1, 'doing');

  insert into public.cards (id, board_id, column_id, title) values (v_card, v_board, v_todo, 'a');
  insert into public.cards (id, board_id, column_id, title) values (v_pcard, v_plain, v_ptodo, 'p');

  -- 1. Entering doing starts the clock.
  update public.cards set column_id = v_doing where id = v_card;
  select * into r from public.cards where id = v_card;
  assert r.agent_doing_since is not null, 'entering doing must set agent_doing_since';
  assert r.agent_work_seconds = 0, 'entering doing must not add time';

  -- 2. Leaving doing banks the stay and stops the clock.
  update public.cards set agent_doing_since = now() - interval '90 seconds' where id = v_card;
  update public.cards set column_id = v_done where id = v_card;
  select * into r from public.cards where id = v_card;
  assert r.agent_doing_since is null, 'leaving doing must clear agent_doing_since';
  assert r.agent_work_seconds between 89 and 92,
    format('first stay should bank ~90s, got %s', r.agent_work_seconds);

  -- 3. A second stay adds to the first (~90 + ~30).
  update public.cards set column_id = v_doing where id = v_card;
  update public.cards set agent_doing_since = now() - interval '30 seconds' where id = v_card;
  update public.cards set column_id = v_done where id = v_card;
  select * into r from public.cards where id = v_card;
  assert r.agent_work_seconds between 119 and 123,
    format('stays should sum to ~120s, got %s', r.agent_work_seconds);
  assert r.agent_doing_since is null, 'second exit must clear agent_doing_since';

  -- 4. Moving between non-doing columns changes nothing.
  update public.cards set column_id = v_todo where id = v_card;
  select * into r from public.cards where id = v_card;
  assert r.agent_doing_since is null and r.agent_work_seconds between 119 and 123,
    'todo/done moves must leave the timing fields alone';

  -- 5. A card on a board without a session is never timed.
  update public.cards set column_id = v_pdoing where id = v_pcard;
  select * into r from public.cards where id = v_pcard;
  assert r.agent_doing_since is null and r.agent_work_seconds = 0,
    'a card on a non-session board must not be timed';
  update public.cards set column_id = v_ptodo where id = v_pcard;
  select * into r from public.cards where id = v_pcard;
  assert r.agent_doing_since is null and r.agent_work_seconds = 0,
    'a card leaving doing on a non-session board must not be timed';

  -- 5b. A card created straight into doing is timed from the insert.
  insert into public.cards (id, board_id, column_id, title) values (v_icard, v_board, v_doing, 'i');
  select * into r from public.cards where id = v_icard;
  assert r.agent_doing_since is not null, 'a card inserted into doing must set agent_doing_since';
  update public.cards set agent_doing_since = now() - interval '60 seconds' where id = v_icard;
  update public.cards set column_id = v_done where id = v_icard;
  select * into r from public.cards where id = v_icard;
  assert r.agent_doing_since is null and r.agent_work_seconds between 59 and 62,
    format('inserted-in-doing card should bank ~60s, got %s', r.agent_work_seconds);
  -- ...but not on a non-session board.
  insert into public.cards (id, board_id, column_id, title) values (gen_random_uuid(), v_plain, v_pdoing, 'pi')
    returning * into r;
  assert r.agent_doing_since is null, 'insert into doing on a non-session board must not be timed';

  -- 6. failed_count follows agent_failed.
  update public.cards set agent_failed = 'x' where id = v_card;
  select failed_count into v_n from public.agent_sessions where id = v_session;
  assert v_n = 1, format('failed_count should be 1 after a failure, got %s', v_n);
  update public.cards set agent_failed = null where id = v_card;
  select failed_count into v_n from public.agent_sessions where id = v_session;
  assert v_n = 0, format('failed_count should be 0 after clearing, got %s', v_n);

  -- needs_you_count still works through the extended recount.
  update public.cards set agent_needs_you = 'q' where id = v_card;
  select needs_you_count into v_n from public.agent_sessions where id = v_session;
  assert v_n = 1, format('needs_you_count should be 1, got %s', v_n);

  -- 7. Check constraints.
  begin
    insert into public.cards (board_id, column_id, title, agent_kind) values (v_board, v_todo, 'b', 'banana');
    raise exception 'agent_kind banana was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.cards (board_id, column_id, title, agent_estimate_min) values (v_board, v_todo, 'b', 0);
    raise exception 'agent_estimate_min 0 was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.cards (board_id, column_id, title, agent_needs_you_kind) values (v_board, v_todo, 'b', 'nope');
    raise exception 'agent_needs_you_kind nope was accepted';
  exception when check_violation then null;
  end;
  insert into public.cards (board_id, column_id, title, agent_kind, agent_estimate_min)
    values (v_board, v_todo, 'ok', 'code', 10080);

  update public.agent_sessions set status = 'paused' where id = v_session;
  update public.agent_sessions set status = 'error' where id = v_session;
  begin
    update public.agent_sessions set status = 'sleeping' where id = v_session;
    raise exception 'status sleeping was accepted';
  exception when check_violation then null;
  end;
end;
$$;

rollback;
