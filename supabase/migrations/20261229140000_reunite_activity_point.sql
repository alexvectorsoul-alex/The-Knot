-- Reunite calls keep their meeting point in the activity log,
-- so the app can show the same pop-up when someone opens it later.
alter table public.activity_log add column if not exists kind text;
alter table public.activity_log add column if not exists point_name text;
alter table public.activity_log add column if not exists latitude double precision;
alter table public.activity_log add column if not exists longitude double precision;
