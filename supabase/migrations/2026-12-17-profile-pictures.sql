-- Profile pictures (2026-12-17): the picture a user chose for themselves.
-- Private on purpose: only the owner can read or write their row, so
-- teammates keep seeing initials. Style, seed and colour are what the
-- client needs to redraw it; the style and colour lists mirror
-- src/components/ui/profilePicture (STYLE_IDS, PICTURE_COLOURS).

create table if not exists public.profile_pictures (
  user_id uuid primary key references auth.users(id) on delete cascade,
  style text not null check (style in ('1d', '2c', '2d', '3a', '4a', '5b', '5c', '5d', '7b', '7c', '8a', '9', '11', '12', '15', '16', '19', '20', '23', '24', '25', '28', '29', '30', '32', '34', '36', '38', '43', '48', '49', '52', '54')),
  seed integer not null check (seed >= 0 and seed < 100000),
  colour text not null check (colour in ('Lime', 'Mauve', 'Copper', 'Honey', 'Mint', 'Blue', 'Sand')),
  updated_at timestamptz not null default now()
);

alter table public.profile_pictures enable row level security;

drop policy if exists "profile_pictures_owner" on public.profile_pictures;
create policy "profile_pictures_owner" on public.profile_pictures
  for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
