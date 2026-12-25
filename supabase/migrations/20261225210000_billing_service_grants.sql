-- The billing functions run as service_role; this project grants table access explicitly.
grant select on public.knots to service_role;
grant select, insert, update on public.stripe_customers to service_role;
grant select, insert, update, delete on public.knot_subscriptions to service_role;
