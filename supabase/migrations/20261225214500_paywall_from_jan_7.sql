-- Launch is free from 1 January; memberships are required from 7 January 2027.
create or replace function public.my_knot_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'access', k.is_comped
              or now() < timestamptz '2027-01-07 00:00:00+01'
              or exists (select 1 from public.knot_subscriptions s
                          where s.knot_id = k.id and s.status in ('active', 'trialing', 'past_due')),
    'comped', k.is_comped,
    'paywall_from', '2027-01-07'
  )
  from public.knots k
  where k.id = public.my_knot_id();
$$;
