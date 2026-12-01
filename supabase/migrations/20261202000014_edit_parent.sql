-- FR1: the family can correct a parent's details after saving them.
-- Consent stays as recorded. The pin code cannot change while care is booked, because caregivers were matched to it.
create or replace function public.update_parent(
  p_parent uuid, p_name text, p_relation text, p_age int, p_address text, p_pin text,
  p_needs text[], p_emergency text)
returns void language plpgsql security definer set search_path = public as $$
declare cur public.parents;
begin
  select * into cur from public.parents where id = p_parent;
  if public.my_role() is distinct from 'family' or not found or cur.family_id is distinct from auth.uid() then
    raise exception 'You can only change your own parent''s details';
  end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Enter your parent''s name'; end if;
  if p_age is null or p_age < 40 or p_age > 120 then raise exception 'Enter an age between 40 and 120'; end if;
  if length(trim(coalesce(p_address,''))) < 8 then raise exception 'Enter the full home address, with street and area'; end if;
  if trim(coalesce(p_pin,'')) !~ '^[1-9][0-9]{5}$' then raise exception 'Enter a 6-digit pin code'; end if;
  if trim(p_pin) <> cur.pin_code and exists (
       select 1 from public.shifts s where s.parent_id = p_parent and s.end_at > now() and s.status in ('scheduled','checked_in')) then
    raise exception 'The pin code cannot change while care is booked, because your caregiver was matched to it. Ask your coordinator to move the booking.';
  end if;
  update public.parents set
    name = trim(p_name),
    relation = coalesce(nullif(trim(p_relation),''),'Parent'),
    age = p_age,
    address = trim(p_address),
    pin_code = trim(p_pin),
    care_needs = coalesce(p_needs,'{}'),
    emergency_contact = nullif(trim(coalesce(p_emergency,'')),'')
  where id = p_parent;
end $$;

revoke execute on function public.update_parent(uuid, text, text, int, text, text, text[], text) from public, anon;
grant execute on function public.update_parent(uuid, text, text, int, text, text, text[], text) to authenticated;

-- One-off tidy-up before the final demo: remove the call request left over from Milestone 4 testing.
delete from public.callbacks where name ilike 'test%' or note ilike '%test%';
