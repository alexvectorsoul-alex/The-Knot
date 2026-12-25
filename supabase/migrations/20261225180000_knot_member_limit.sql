-- A Knot holds its creator plus up to 10 invited people.
create or replace function public.join_knot(p_code text, p_display_name text)
returns public.knots language plpgsql volatile security definer set search_path = '' as $$
declare
  target public.knots;
  invited int;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'You are already in a Knot';
  end if;

  -- Lock the Knot row so two people joining at once can't both take the last place
  select * into target from public.knots where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'Invalid Knot code'; end if;

  select count(*) into invited
    from public.members m
   where m.knot_id = target.id
     and m.user_id is distinct from target.created_by;
  if invited >= 10 then
    raise exception 'This Knot is full: it already has 10 invited people';
  end if;

  insert into public.members (knot_id, user_id, display_name, avatar_initials)
  values (target.id, auth.uid(), btrim(p_display_name), public.initials_of(p_display_name));

  perform public.write_activity(target.id, 'joined the Knot');
  return target;
end;
$$;
