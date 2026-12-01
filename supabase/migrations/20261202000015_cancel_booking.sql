-- Family can cancel a booking. Shifts that have not started are removed (the caregiver's calendar frees up);
-- a shift already under way and every past visit stay on record. Checkout is simulated, so the refund is only shown.
create or replace function public.cancel_booking(p_booking uuid)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bookings; fam uuid; n_days int; refund numeric;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'This booking could not be found'; end if;
  select family_id into fam from public.parents where id = b.parent_id;
  if public.my_role() is distinct from 'family' or fam is distinct from auth.uid() then
    raise exception 'You can only cancel your own bookings';
  end if;
  if b.status <> 'active' then raise exception 'This booking is already %', b.status; end if;
  if b.end_date < (now() at time zone 'Asia/Kolkata')::date then raise exception 'This booking has already ended'; end if;

  -- Unused days: original shifts (not replacements) that have not started yet.
  select count(*) into n_days from public.shifts
   where booking_id = b.id and replacement_of is null and status = 'scheduled' and start_at > now();
  refund := n_days * b.day_rate;

  -- A missed visit in this booking no longer needs a replacement.
  update public.alerts set resolved_at = now(), resolved_by = auth.uid(), note = 'Booking cancelled by the family'
   where resolved_at is null and type = 'no_show'
     and shift_id in (select id from public.shifts where booking_id = b.id);

  delete from public.shifts where booking_id = b.id and status = 'scheduled' and start_at > now();
  update public.bookings set status = 'cancelled' where id = b.id;
  return json_build_object('days', n_days, 'refund', refund);
end $$;

revoke execute on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;
