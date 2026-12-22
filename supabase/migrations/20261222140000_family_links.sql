-- Family members a user links ("Family" in the Knot screen).
-- Private to the user who added them: not visible to the rest of the Knot.
-- Synced so they show on every device the user signs in on.

create table public.family_links (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  relation    text not null default 'Family member' check (char_length(relation) <= 40),
  location    text check (char_length(location) <= 120),
  email       text check (email is null or (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$')),
  created_at  timestamptz not null default now()
);
create index family_links_user_id_idx on public.family_links (user_id, created_at);

alter table public.family_links enable row level security;

create policy "own family links" on public.family_links
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.family_links from anon, authenticated;
grant select, insert, delete on public.family_links to authenticated;
grant update (name, relation, location, email) on public.family_links to authenticated;

-- Live updates between the user's own devices (realtime respects RLS)
alter publication supabase_realtime add table public.family_links;
