-- Supplies: an "Other" category, and who in the Knot actually has each item.
-- user_id stays "who added it"; holder_id is "who has it" (null = the person who added it).

alter type public.supply_category add value if not exists 'Other';

alter table public.supplies
  add column holder_id uuid references auth.users (id) on delete set null;
create index supplies_holder_id_idx on public.supplies (holder_id);

-- The holder must be someone in my Knot.
drop policy "add own supplies" on public.supplies;
create policy "add own supplies" on public.supplies
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select public.my_knot_id()) is not null
    and (holder_id is null or holder_id = any (coalesce((select public.my_knot_user_ids()), '{}')))
  );

drop policy "edit knot supplies" on public.supplies;
create policy "edit knot supplies" on public.supplies
  for update to authenticated
  using (user_id = any (coalesce((select public.my_knot_user_ids()), '{}')))
  with check (
    user_id = any (coalesce((select public.my_knot_user_ids()), '{}'))
    and (holder_id is null or holder_id = any (coalesce((select public.my_knot_user_ids()), '{}')))
  );

grant update (holder_id) on public.supplies to authenticated;
