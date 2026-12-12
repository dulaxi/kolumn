-- Lock down SECURITY DEFINER functions that act (audit 2026-12-12, S2 + S3;
-- docs/audits/2026-12-12/platform.md). Owner's go-ahead 2026-12-12.
--
-- Postgres grants EXECUTE to PUBLIC by default, so anon (signed out) could
-- call these over /rest/v1/rpc. They all run as their owner and skip RLS.
--
-- Deliberately NOT touched:
--   * the get_my_* / can_see_project helpers: RLS policies scoped to the
--     `public` role call them, so revoking anon would turn a signed-out
--     query's empty result into a permission error. They return nothing
--     without auth.uid().
--   * increment_chat_usage (S1): AI path, deferred by the owner.

-- S2: next_task_number bumped any board's counter for anyone. It now only
-- counts for boards the caller can work on (members + workspace members,
-- same set the cards policies use).
create or replace function public.next_task_number(target_board_id uuid)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  result int;
begin
  update public.boards
    set next_task_number = next_task_number + 1
    where id = target_board_id
      and id in (select public.get_my_board_ids())
    returning next_task_number - 1 into result;

  return coalesce(result, 1);
end;
$function$;

-- S2 + S3: signed-in users only.
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.next_task_number(uuid)',
    'public.accept_invitation(uuid)',
    'public.decline_invitation(uuid)',
    'public.accept_workspace_invitation(uuid)',
    'public.decline_workspace_invitation(uuid)',
    'public.leave_board(uuid)',
    'public.leave_workspace(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated, service_role', fn);
  end loop;
end $$;

-- A trigger function (on auth.users insert); nobody calls it over RPC.
revoke execute on function public.create_getting_started_board() from public, anon, authenticated;
