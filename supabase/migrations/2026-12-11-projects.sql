-- Projects (2026-12-11): a project groups boards and chats and carries shared
-- context (goal, instructions, files). Spec:
-- docs/superpowers/specs/2026-12-11-projects-design.md
--
-- Sharing is derived, not new: you see a project if you own it or are a
-- member of any board in it. Only the owner edits a project or moves boards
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
-- can_see_project: owner, or a member of any board in the project.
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
    join public.board_members m on m.board_id = b.id
    where b.project_id = p and m.user_id = (select auth.uid())
  )
$$;

alter table public.projects enable row level security;

drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects
  for select to authenticated
  using (public.can_see_project(id));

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
alter policy "Authenticated users can create boards" on public.boards
  with check (
    owner_id = (select auth.uid())
    and (project_id is null or exists (
      select 1 from public.projects p
      where p.id = boards.project_id and p.owner_id = (select auth.uid())
    ))
  );

alter policy "Board owners can update boards" on public.boards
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

-- Same owner rule as before; the with check also proves the user can see the
-- place they file the chat under.
drop policy if exists "chat_threads_owner" on public.chat_threads;
create policy "chat_threads_owner" on public.chat_threads
  for all using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (board_id is null or board_id in (select public.get_my_board_ids()))
    and (project_id is null or public.can_see_project(project_id))
  );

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
  storage_path text not null,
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
    or (board_id is not null and board_id in (select public.get_my_board_ids()))
  );

drop policy if exists "context_files_insert" on public.context_files;
create policy "context_files_insert" on public.context_files
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      (project_id is not null and exists (
        select 1 from public.projects p
        where p.id = context_files.project_id and p.owner_id = (select auth.uid())
      ))
      or (board_id is not null and board_id in (select public.get_my_board_ids()))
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
      or (board_id is not null and board_id in (select public.get_my_board_ids()))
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
