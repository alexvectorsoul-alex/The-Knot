-- The Knot: initial schema
-- Rebuilt from the app code. Every table has Row Level Security: a user can
-- only see and change data of the one Knot (group) they belong to.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.status_type as enum ('ok', 'help', 'critical');
create type public.marker_category as enum ('meeting', 'danger', 'resource', 'shelter');
create type public.supply_category as enum ('Water', 'Food', 'Medicine', 'Energy', 'Tools', 'Communications');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.knots (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name        text check (char_length(name) <= 60),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz default now()
);

create table public.members (
  id                  uuid primary key default gen_random_uuid(),
  knot_id             uuid not null references public.knots (id) on delete cascade,
  -- One Knot per user: the app reads "my membership" with a single lookup
  user_id             uuid not null unique references auth.users (id) on delete cascade,
  display_name        text not null check (char_length(btrim(display_name)) between 1 and 40),
  avatar_initials     text check (char_length(avatar_initials) <= 3),
  status              public.status_type,
  last_check_in       timestamptz,
  latitude            double precision check (latitude between -90 and 90),
  longitude           double precision check (longitude between -180 and 180),
  location_updated_at timestamptz,
  created_at          timestamptz default now()
);
create index members_knot_id_idx on public.members (knot_id);

create table public.supplies (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  category    public.supply_category not null,
  need        numeric not null default 0 check (need >= 0),
  have        numeric not null default 0 check (have >= 0),
  unit        text not null check (char_length(unit) <= 20),
  acquired    boolean not null default false,
  created_at  timestamptz default now()
);
create index supplies_user_id_idx on public.supplies (user_id);

create table public.map_markers (
  id          uuid primary key default gen_random_uuid(),
  knot_id     uuid not null references public.knots (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  category    public.marker_category not null,
  latitude    double precision not null check (latitude between -90 and 90),
  longitude   double precision not null check (longitude between -180 and 180),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz default now()
);
create index map_markers_knot_id_idx on public.map_markers (knot_id);

create table public.activity_log (
  id             uuid primary key default gen_random_uuid(),
  knot_id        uuid not null references public.knots (id) on delete cascade,
  actor_user_id  uuid references auth.users (id) on delete set null,
  actor_name     text not null,
  action         text not null,
  created_at     timestamptz not null default now()
);
create index activity_log_knot_created_idx on public.activity_log (knot_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so policies can use them without
-- recursing into the members table's own policies)
-- ---------------------------------------------------------------------------
create function public.my_knot_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select knot_id from public.members where user_id = auth.uid();
$$;

create function public.my_knot_user_ids()
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(user_id), '{}')
  from public.members
  where knot_id = (select knot_id from public.members where user_id = auth.uid());
$$;

create function public.log_actor_name(p_knot_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select display_name from public.members where user_id = auth.uid() and knot_id = p_knot_id),
    'Someone');
$$;

create function public.initials_of(p_name text)
returns text language sql immutable set search_path = '' as $$
  select upper(left(coalesce(string_agg(left(w, 1), '' order by ord), '?'), 2))
  from unnest(regexp_split_to_array(btrim(p_name), '\s+')) with ordinality as t(w, ord)
  where w <> '';
$$;

create function public.generate_knot_code()
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  -- No 0/O/1/I so codes are easy to read aloud
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into candidate
      from generate_series(1, 6);
    exit when not exists (select 1 from public.knots where code = candidate);
  end loop;
  return candidate;
end;
$$;

-- Internal: write an activity entry for the current user
create function public.write_activity(p_knot_id uuid, p_action text)
returns void language sql volatile security definer set search_path = '' as $$
  insert into public.activity_log (knot_id, actor_user_id, actor_name, action)
  select p_knot_id, auth.uid(), public.log_actor_name(p_knot_id), p_action
  where exists (select 1 from public.knots where id = p_knot_id);
$$;

-- ---------------------------------------------------------------------------
-- RPCs called by the app
-- ---------------------------------------------------------------------------
create function public.create_knot(p_display_name text, p_knot_name text default null)
returns public.knots language plpgsql volatile security definer set search_path = '' as $$
declare
  new_knot public.knots;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'You are already in a Knot';
  end if;

  insert into public.knots (code, name, created_by)
  values (public.generate_knot_code(), nullif(btrim(p_knot_name), ''), auth.uid())
  returning * into new_knot;

  insert into public.members (knot_id, user_id, display_name, avatar_initials)
  values (new_knot.id, auth.uid(), btrim(p_display_name), public.initials_of(p_display_name));

  perform public.write_activity(new_knot.id, 'created the Knot');
  return new_knot;
end;
$$;

create function public.join_knot(p_code text, p_display_name text)
returns public.knots language plpgsql volatile security definer set search_path = '' as $$
declare
  target public.knots;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'You are already in a Knot';
  end if;

  select * into target from public.knots where code = upper(btrim(p_code));
  if not found then raise exception 'Invalid Knot code'; end if;

  insert into public.members (knot_id, user_id, display_name, avatar_initials)
  values (target.id, auth.uid(), btrim(p_display_name), public.initials_of(p_display_name));

  perform public.write_activity(target.id, 'joined the Knot');
  return target;
end;
$$;

-- Atomic +/- on a supply's "have" (several people can tap at once)
create function public.adjust_supply_have(p_id uuid, p_delta numeric)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.supplies
     set have = greatest(0, have + p_delta)
   where id = p_id
     and user_id = any (public.my_knot_user_ids());
  if not found then raise exception 'Supply not found'; end if;
end;
$$;

-- One history entry for a burst of +/- taps (the app debounces them)
create function public.log_supply_have_change(p_id uuid, p_total_delta numeric)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  s public.supplies;
  k uuid := public.my_knot_id();
begin
  if p_total_delta = 0 or k is null then return; end if;
  select * into s from public.supplies
   where id = p_id and user_id = any (public.my_knot_user_ids());
  if not found then return; end if;

  perform public.write_activity(k,
    case when p_total_delta > 0 then 'added ' else 'used ' end
    || case when abs(p_total_delta) = trunc(abs(p_total_delta))
            then trunc(abs(p_total_delta))::bigint::text
            else rtrim(rtrim(abs(p_total_delta)::text, '0'), '.') end
    || ' ' || s.unit || ' of ' || s.name);
end;
$$;

-- ---------------------------------------------------------------------------
-- Activity triggers
-- ---------------------------------------------------------------------------
create function public.on_member_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and new.status is not null then
    perform public.write_activity(new.knot_id,
      case new.status when 'ok' then 'reported I''m Ok'
                      when 'help' then 'Need Help'
                      else 'Critical State' end);
  end if;
  return new;
end;
$$;
create trigger member_status_activity
  after update of status on public.members
  for each row execute function public.on_member_status_change();

-- When someone leaves (or deletes their account): log it, and if they created
-- the Knot hand it to the longest-standing member, or delete it if empty.
create function public.on_member_removed()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  successor uuid;
begin
  if not exists (select 1 from public.knots where id = old.knot_id) then
    return old; -- the whole Knot is being deleted
  end if;

  insert into public.activity_log (knot_id, actor_user_id, actor_name, action)
  values (old.knot_id, null, old.display_name, 'left the Knot');

  if exists (select 1 from public.knots
              where id = old.knot_id and (created_by = old.user_id or created_by is null)) then
    select user_id into successor from public.members
     where knot_id = old.knot_id order by created_at limit 1;
    if successor is null then
      delete from public.knots where id = old.knot_id;
    else
      update public.knots set created_by = successor where id = old.knot_id;
    end if;
  end if;
  return old;
end;
$$;
create trigger member_removed_activity
  after delete on public.members
  for each row execute function public.on_member_removed();

create function public.on_supply_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  k uuid := public.my_knot_id();
begin
  if k is null then return coalesce(new, old); end if;
  if tg_op = 'INSERT' then
    perform public.write_activity(k, 'added ' || new.name || ' to supplies');
  elsif tg_op = 'DELETE' then
    perform public.write_activity(k, 'removed ' || old.name || ' from supplies');
  elsif new.acquired and not old.acquired then
    perform public.write_activity(k, 'marked ' || new.name || ' as acquired');
  end if;
  return coalesce(new, old);
end;
$$;
create trigger supply_activity
  after insert or delete or update of acquired on public.supplies
  for each row execute function public.on_supply_change();

create function public.on_marker_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_activity(new.knot_id, 'marked ' || new.category::text || ' point: ' || new.name);
  else
    perform public.write_activity(old.knot_id, 'removed map point: ' || old.name);
  end if;
  return coalesce(new, old);
end;
$$;
create trigger marker_activity
  after insert or delete on public.map_markers
  for each row execute function public.on_marker_change();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.knots        enable row level security;
alter table public.members      enable row level security;
alter table public.supplies     enable row level security;
alter table public.map_markers  enable row level security;
alter table public.activity_log enable row level security;

-- Knots: members see their own Knot; only the creator deletes it.
-- Creating and joining only happen through the RPCs above.
create policy "members read their knot" on public.knots
  for select to authenticated using (id = (select public.my_knot_id()));
create policy "creator deletes knot" on public.knots
  for delete to authenticated using (created_by = (select auth.uid()));

-- Members: see your group; edit only your own row; leave unless you're the creator.
create policy "read own knot members" on public.members
  for select to authenticated using (knot_id = (select public.my_knot_id()));
create policy "update own member row" on public.members
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "leave knot unless creator" on public.members
  for delete to authenticated using (
    user_id = (select auth.uid())
    and not exists (select 1 from public.knots k where k.id = knot_id and k.created_by = (select auth.uid())));

-- Supplies: a shared inventory for the whole Knot.
create policy "read knot supplies" on public.supplies
  for select to authenticated using (user_id = any (coalesce((select public.my_knot_user_ids()), '{}')));
create policy "add own supplies" on public.supplies
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.my_knot_id()) is not null);
create policy "edit knot supplies" on public.supplies
  for update to authenticated
  using (user_id = any (coalesce((select public.my_knot_user_ids()), '{}')))
  with check (user_id = any (coalesce((select public.my_knot_user_ids()), '{}')));
create policy "delete knot supplies" on public.supplies
  for delete to authenticated using (user_id = any (coalesce((select public.my_knot_user_ids()), '{}')));

-- Map markers: shared within the Knot.
create policy "read knot markers" on public.map_markers
  for select to authenticated using (knot_id = (select public.my_knot_id()));
create policy "add knot markers" on public.map_markers
  for insert to authenticated
  with check (knot_id = (select public.my_knot_id()) and created_by = (select auth.uid()));
create policy "delete knot markers" on public.map_markers
  for delete to authenticated using (knot_id = (select public.my_knot_id()));

-- Activity log: read-only for the group; written only by the functions above.
create policy "read knot activity" on public.activity_log
  for select to authenticated using (knot_id = (select public.my_knot_id()));

-- ---------------------------------------------------------------------------
-- Privileges: nothing for anonymous visitors; logged-in users can only touch
-- the columns the app needs (e.g. nobody can move a member to another Knot).
-- ---------------------------------------------------------------------------
revoke all on public.knots, public.members, public.supplies, public.map_markers, public.activity_log from anon, authenticated;

grant select, delete on public.knots to authenticated;
grant select, delete on public.members to authenticated;
grant update (display_name, avatar_initials, status, last_check_in, latitude, longitude, location_updated_at)
  on public.members to authenticated;
grant select, insert, delete on public.supplies to authenticated;
grant update (name, category, need, have, unit, acquired) on public.supplies to authenticated;
grant select, insert, delete on public.map_markers to authenticated;
grant select on public.activity_log to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.create_knot(text, text),
  public.join_knot(text, text),
  public.adjust_supply_have(uuid, numeric),
  public.log_supply_have_change(uuid, numeric),
  public.my_knot_id(),
  public.my_knot_user_ids(),
  public.log_actor_name(uuid)
  to authenticated;
revoke execute on function public.generate_knot_code(), public.write_activity(uuid, text) from authenticated;

-- ---------------------------------------------------------------------------
-- Realtime (postgres_changes respects the RLS policies above)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table
  public.members, public.supplies, public.map_markers, public.activity_log;
