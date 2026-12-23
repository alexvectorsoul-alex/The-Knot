-- "Last seen": when a member last had the app open. Only a timestamp, never a
-- location, so it adds nothing to what the privacy policy says about location.
alter table public.members add column if not exists last_seen_at timestamptz;
grant update (last_seen_at) on public.members to authenticated;
