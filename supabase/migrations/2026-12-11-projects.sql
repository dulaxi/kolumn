-- Projects (2026-12-11): a project groups boards and chats and carries shared
-- context (goal, instructions, files). Spec:
-- docs/superpowers/specs/2026-12-11-projects-design.md
--
-- Sharing is derived, not new: you see a project if you own it or can see
-- any board in it (board member, or workspace member for a workspace board). Only the owner edits a project or moves boards
-- into it. Deleting a project keeps its boards and chats (set null); its own
-- context files go with it (cascade). A chat has at most one place (a board
-- or a project), and a context file at most one scope.

-- ------------------------------------------------------------
-- projects
-- ------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  goal text not null default '' check (char_length(goal) <= 2000),
  instructions text not null default '' check (char_length(instructions) <= 20000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_owner_id on public.projects (owner_id);

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- A board's place and context
-- ------------------------------------------------------------
alter table public.boards
  add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.boards
  add column if not exists instructions text not null default ''
  check (char_length(instructions) <= 20000);

create index if not exists boards_project_id on public.boards (project_id);

-- "Every project uses": the user's own instructions applied to all projects.
alter table public.profiles
  add column if not exists project_instructions text not null default ''
  check (char_length(project_instructions) <= 20000);

-- ------------------------------------------------------------
-- get_my_visible_board_ids: boards the user can read as a member — a
-- board_members row, or a workspace board in one of their workspaces. Same
-- access as the boards read policy's member + workspace branches
-- (get_my_board_ids covers board_members only). Pending invitees are left
-- out: an invite preview is not access to the board's project or files.
-- ------------------------------------------------------------
create or replace function public.get_my_visible_board_ids()
returns setof uuid
language sql
security definer
stable
set search_path = ''
as $$
  select board_id from public.board_members where user_id = (select auth.uid())
  union
  select b.id from public.boards b
  join public.workspace_members wm on wm.workspace_id = b.workspace_id
  where wm.user_id = (select auth.uid())
$$;

-- ------------------------------------------------------------
-- can_see_project: owner, or can see any board in the project.
-- security definer (like get_my_board_ids) so policies that call it never
-- recurse through projects / boards / board_members RLS.
-- ------------------------------------------------------------
create or replace function public.can_see_project(p uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.projects
    where id = p and owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.boards b
    where b.project_id = p
      and b.id in (select public.get_my_visible_board_ids())
  )
$$;

alter table public.projects enable row level security;

-- owner_id first: can_see_project is STABLE and can't see a row being
-- inserted, so insert().select() / upsert-returning needs the direct check.
drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.can_see_project(id));

drop policy if exists "projects_insert" on public.projects;
create policy "projects_insert" on public.projects
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "projects_update" on public.projects;
create policy "projects_update" on public.projects
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "projects_delete" on public.projects;
create policy "projects_delete" on public.projects
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Only a project's owner can put a board into it. Without this, a board owner
-- who learned a project id could attach a board and, through can_see_project,
-- read someone else's project.
-- Dropped (if exists) and recreated rather than altered in place: altering a
-- policy by a name the live DB lacks aborts the whole migration. Before applying,
-- check `select policyname, cmd from pg_policies where tablename = 'boards'`:
-- a differently named permissive insert/update policy would survive this and
-- keep the hole open (permissive policies OR together).
drop policy if exists "Authenticated users can create boards" on public.boards;
create policy "Authenticated users can create boards"
  on public.boards for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and (project_id is null or exists (
      select 1 from public.projects p
      where p.id = boards.project_id and p.owner_id = (select auth.uid())
    ))
  );

drop policy if exists "Board owners can update boards" on public.boards;
create policy "Board owners can update boards"
  on public.boards for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (project_id is null or exists (
      select 1 from public.projects p
      where p.id = boards.project_id and p.owner_id = (select auth.uid())
    ))
  );

-- ------------------------------------------------------------
-- A chat's place: a board, a project, or neither — never both.
-- ------------------------------------------------------------
alter table public.chat_threads
  add column if not exists board_id uuid references public.boards(id) on delete set null;
alter table public.chat_threads
  add column if not exists project_id uuid references public.projects(id) on delete set null;

alter table public.chat_threads drop constraint if exists chat_threads_one_place;
alter table public.chat_threads
  add constraint chat_threads_one_place check (num_nonnulls(board_id, project_id) <= 1);

create index if not exists chat_threads_board_id on public.chat_threads (board_id);
create index if not exists chat_threads_project_id on public.chat_threads (project_id);

-- The policy stays the plain owner rule. The place is checked by a trigger
-- only when it is set or changed, so a user who later loses access to the
-- board or project can still rename, star and message their own chat.
drop policy if exists "chat_threads_owner" on public.chat_threads;
create policy "chat_threads_owner" on public.chat_threads
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.check_chat_thread_place()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  prev_board uuid;
  prev_project uuid;
  had_row boolean := false;
begin
  -- Service-role writes (no auth.uid()) are trusted, as RLS would be bypassed.
  if (select auth.uid()) is null then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    prev_board := old.board_id;
    prev_project := old.project_id;
    had_row := true;
  else
    -- The client saves threads with upsert, and BEFORE INSERT fires for every
    -- upsert row before the conflict is resolved. If the row already exists,
    -- this "insert" is really an update: compare against the stored place.
    select t.board_id, t.project_id into prev_board, prev_project
    from public.chat_threads t where t.id = new.id;
    had_row := found;
  end if;
  if new.board_id is not null
     and not (had_row and new.board_id is not distinct from prev_board)
     and new.board_id not in (select public.get_my_visible_board_ids()) then
    raise exception 'cannot file a chat under a board you cannot see'
      using errcode = '42501';
  end if;
  if new.project_id is not null
     and not (had_row and new.project_id is not distinct from prev_project)
     and not public.can_see_project(new.project_id) then
    raise exception 'cannot file a chat under a project you cannot see'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_chat_thread_place() from public, anon, authenticated;

drop trigger if exists check_chat_thread_place on public.chat_threads;
create trigger check_chat_thread_place
  before insert or update of board_id, project_id on public.chat_threads
  for each row execute function public.check_chat_thread_place();

-- ------------------------------------------------------------
-- context_files: files scoped to a project, a board, or the user
-- ("Every project uses"). Bytes live in the context-files bucket under
-- <user_id>/...; this row is the index and the access check.
-- ------------------------------------------------------------
create table if not exists public.context_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  board_id uuid references public.boards(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 255),
  size bigint not null check (size >= 0 and size <= 31457280),
  mime text not null default '',
  -- Unique, and the insert policy pins its first segment to the uploader.
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  constraint context_files_one_scope check (num_nonnulls(project_id, board_id) <= 1)
);

create index if not exists context_files_user_id on public.context_files (user_id);
create index if not exists context_files_project_id on public.context_files (project_id);
create index if not exists context_files_board_id on public.context_files (board_id);

alter table public.context_files enable row level security;

drop policy if exists "context_files_select" on public.context_files;
create policy "context_files_select" on public.context_files
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (project_id is not null and public.can_see_project(project_id))
    or (board_id is not null and board_id in (select public.get_my_visible_board_ids()))
  );

drop policy if exists "context_files_insert" on public.context_files;
create policy "context_files_insert" on public.context_files
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    -- The row may only point into the uploader's own folder; the storage read
    -- policy trusts storage_path, so this is what keeps it honest.
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and (
      (project_id is not null and exists (
        select 1 from public.projects p
        where p.id = context_files.project_id and p.owner_id = (select auth.uid())
      ))
      or (board_id is not null and board_id in (select public.get_my_visible_board_ids()))
      or (project_id is null and board_id is null)
    )
  );

drop policy if exists "context_files_delete" on public.context_files;
create policy "context_files_delete" on public.context_files
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and (
      (project_id is not null and exists (
        select 1 from public.projects p
        where p.id = context_files.project_id and p.owner_id = (select auth.uid())
      ))
      or (board_id is not null and board_id in (select public.get_my_visible_board_ids()))
      or (project_id is null and board_id is null)
    )
  );

-- ------------------------------------------------------------
-- Storage: private bucket, 30 MB per file. Uploads and deletes only in your
-- own <user_id>/ folder (the attachments shape); reads are allowed for your
-- own folder or any object a context_files row you can see points at.
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('context-files', 'context-files', false, 31457280)
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "Users can upload own context files" on storage.objects;
create policy "Users can upload own context files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'context-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can read visible context files" on storage.objects;
create policy "Users can read visible context files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'context-files'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.context_files f
        where f.storage_path = storage.objects.name
      )
    )
  );

drop policy if exists "Users can delete own context files" on storage.objects;
create policy "Users can delete own context files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'context-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
