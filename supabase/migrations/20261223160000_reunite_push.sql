-- Reunite: a member can send the chosen meeting point to the whole Knot as a push alert.
-- push_log now records what kind of push went out, so Reunite has its own 2-minute limit.
alter table public.push_log add column if not exists kind text not null default 'alert';
alter table public.push_log alter column status drop not null;

-- The alert function reads the chosen point and writes the activity line.
grant select on public.map_markers to service_role;
grant insert on public.activity_log to service_role;
