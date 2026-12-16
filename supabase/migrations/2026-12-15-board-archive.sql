-- Boards can be archived (owner, 2026-12-15). An archived board leaves every
-- list (sidebar, search, project pages, Pinned) and comes back from the
-- sidebar's "Archived boards" dialog. Null = active. Only the owner can set
-- it: the existing "Board owners can update boards" policy already covers it.
alter table public.boards add column if not exists archived_at timestamptz;

comment on column public.boards.archived_at is 'Null = active; set = archived (hidden from lists, restorable by the owner)';
