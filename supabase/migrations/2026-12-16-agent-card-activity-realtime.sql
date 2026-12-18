-- Stream card_activity inserts so an open session panel sees new agent activity (RLS "Members can view card activity" scopes rows to the user's boards).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'card_activity'
  ) then
    alter publication supabase_realtime add table public.card_activity;
  end if;
end $$;
