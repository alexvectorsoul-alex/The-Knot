-- Push alerts: when someone switches to HELP or CRITICAL, the rest of their Knot
-- gets a push notification even with the app closed.

create extension if not exists pg_net with schema extensions;

-- Each device a person turned alerts on for. Owner-only.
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
revoke all on public.push_subscriptions from anon;
grant select, delete on public.push_subscriptions to authenticated;

-- Save this device for the signed-in user. A device that was used by someone
-- else before (shared phone, sign-out without turning alerts off) moves over.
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
revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- Server-only tables: no policies, so only the service role (the edge function) can use them.
create table public.push_keys (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  created_at timestamptz not null default now()
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;

create table public.push_log (
  id bigint generated always as identity primary key,
  member_user_id uuid not null,
  status public.status_type not null,
  sent_at timestamptz not null default now()
);
create index push_log_member_idx on public.push_log (member_user_id, sent_at desc);
alter table public.push_log enable row level security;
revoke all on public.push_log from anon, authenticated;

-- Fire the edge function when a status changes to HELP or CRITICAL. It only
-- receives the user id and re-reads everything from the database itself.
create function public.on_member_alert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('help', 'critical') and new.status is distinct from old.status then
    perform net.http_post(
      url := 'https://rxbrjckfngnbwrjzhudo.supabase.co/functions/v1/notify-knot',
      body := jsonb_build_object('user_id', new.user_id),
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 5000
    );
  end if;
  return new;
end;
$$;
create trigger member_alert_push
  after update of status on public.members
  for each row execute function public.on_member_alert();
