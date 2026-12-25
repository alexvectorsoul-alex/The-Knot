-- Memberships paid through Stripe. Only the Stripe webhook (service role) writes here.

-- Stripe customer per user: server-only, no access for app users
create table public.stripe_customers (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  customer_id text not null unique,
  created_at  timestamptz default now()
);
alter table public.stripe_customers enable row level security;
revoke all on public.stripe_customers from anon, authenticated;

-- One membership per Knot
create table public.knot_subscriptions (
  knot_id                uuid primary key references public.knots (id) on delete cascade,
  owner_id               uuid references auth.users (id) on delete set null,
  stripe_subscription_id text unique,
  status                 text not null,            -- Stripe status: active, trialing, past_due, canceled...
  plan_interval          text,                     -- month | year
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  updated_at             timestamptz default now()
);
alter table public.knot_subscriptions enable row level security;

create policy "knot members read their membership"
  on public.knot_subscriptions for select to authenticated
  using (knot_id = public.my_knot_id());

revoke all on public.knot_subscriptions from anon, authenticated;
grant select on public.knot_subscriptions to authenticated;
