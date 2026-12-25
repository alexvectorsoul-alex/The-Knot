-- From 1 January 2027 a Knot needs a membership (or a 7-day trial) unless it is a founder Knot.
alter table public.knots add column if not exists is_comped boolean not null default false;

-- Founder Knots from the beta stay free
update public.knots set is_comped = true
 where id in ('3ffc07fa-0298-4231-ad2e-8f18133a8491', 'f6c5e1b1-f4c5-4a8d-9a32-31bed83fa694');

-- Does the caller's Knot have access right now?
create or replace function public.my_knot_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'access', k.is_comped
              or now() < timestamptz '2027-01-01 00:00:00+01'
              or exists (select 1 from public.knot_subscriptions s
                          where s.knot_id = k.id and s.status in ('active', 'trialing', 'past_due')),
    'comped', k.is_comped,
    'paywall_from', '2027-01-01'
  )
  from public.knots k
  where k.id = public.my_knot_id();
$$;
revoke all on function public.my_knot_access() from public, anon;
grant execute on function public.my_knot_access() to authenticated;
