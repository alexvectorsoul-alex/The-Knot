-- Push alerts: when someone switches to HELP or CRITICAL, the app asks the
-- notify-knot function to notify the rest of their Knot, even with the app closed.
-- No database extensions and no outgoing calls from the database.

-- Each device a person turned alerts on for. Only its owner can see or delete it.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "own push subscriptions" on public.push_subscriptions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Save this device for the signed-in user. A device that someone else used
-- before (shared phone, sign-out without turning alerts off) moves over.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then raise exception 'bad endpoint'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values ((select auth.uid()), p_endpoint, p_p256dh, p_auth);
end;
$$;

-- Server-only tables: row level security with no policies, so only the
-- notify-knot function (service role) can read or write them.
create table public.push_keys (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  created_at timestamptz not null default now()
);
alter table public.push_keys enable row level security;

create table public.push_log (
  id bigint generated always as identity primary key,
  member_user_id uuid not null,
  status public.status_type not null,
  sent_at timestamptz not null default now()
);
create index push_log_member_idx on public.push_log (member_user_id, sent_at desc);
alter table public.push_log enable row level security;

grant select, delete on public.push_subscriptions to authenticated;

-- The notify-knot function (service role) needs these; this project does not grant them by default.
grant select, insert, update, delete on public.push_keys to service_role;
grant select, insert, delete on public.push_log to service_role;
grant select, insert, update, delete on public.push_subscriptions to service_role;
grant select on public.members to service_role;
