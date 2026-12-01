import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { q, rpc, supabase } from '../../lib/supabase';
import { useLive } from '../../lib/hooks';
import { dayLabel, firstName, inr, parentLabel, shortDate, time, todayIST } from '../../lib/format';
import Icon from '../../components/Icon';
import { Avatar, Confirm, Empty, ErrorBox, Pill, useToast } from '../../components/ui';
import { Screen, ScreenLoading } from '../../components/layout';

const statusOf = (b: any, today: string) =>
  b.status === 'cancelled' ? { t: 'Cancelled', tone: 'bad' as const }
    : b.end_date < today || b.status === 'completed' ? { t: 'Ended', tone: undefined }
      : b.start_date > today ? { t: 'Upcoming', tone: 'warn' as const } : { t: 'Active', tone: 'ok' as const };

/** Every booking the family has made, newest first. */
export function Bookings() {
  const today = todayIST();
  const { data, loading, error } = useLive(() => q<any[]>(supabase.from('bookings')
    .select('id, start_date, end_date, days, shift_hours, status, total_amount, caregiver:caregivers(name, initials), parent:parents(name, relation)')
    .order('start_date', { ascending: false })), [], 0);
  if (loading) return <ScreenLoading title="Bookings" back="/f" blocks={[90, 90, 90]} />;
  return (
    <Screen title="Bookings" sub="Each booking’s day-by-day schedule. Open one to see it or cancel it." back="/f" backLabel="Home">
      <ErrorBox msg={error} />
      {!data?.length ? (
        <div className="panel"><Empty icon="cal" title="No bookings yet" action={<Link className="btn" to="/f/book">Book a verified caregiver</Link>}>Bookings run for at least 14 days.</Empty></div>
      ) : (
        <div className="panel flush">
          {data.map(b => {
            const st = statusOf(b, today);
            return (
              <Link key={b.id} className="li" to={`/f/booking/${b.id}`}>
                <Avatar text={b.caregiver?.initials || '?'} tone="brand" size="sm" />
                <span className="li-t"><b>{parentLabel(b.parent)} with {firstName(b.caregiver?.name)}</b>
                  <span>{b.shift_hours}-hour shifts, {shortDate(b.start_date)} to {shortDate(b.end_date)}</span></span>
                <Pill tone={st.tone}>{st.t}</Pill>
                <Icon name="chev" size="sm" className="ic-sm chev" />
              </Link>
            );
          })}
        </div>
      )}
    </Screen>
  );
}

/** One booking: summary, every day with its caregiver and status, and cancel. */
export function BookingSchedule() {
  const { id } = useParams();
  const toast = useToast();
  const today = todayIST();
  const [tick, setTick] = useState(0);
  const { data, loading, error } = useLive(async () => {
    const b = await q<any>(supabase.from('bookings')
      .select('*, caregiver:caregivers(name, initials), parent:parents(id, name, relation)').eq('id', id).single());
    const shifts = await q<any[]>(supabase.from('shifts')
      .select('id, shift_date, start_at, end_at, status, replacement_of, caregiver:caregivers(name)').eq('booking_id', id).order('start_at'));
    return { b, shifts };
  }, [id, tick], 0);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (loading) return <ScreenLoading title="Schedule" back="/f/bookings" blocks={[140, 300]} />;
  if (!data?.b) return <Screen title="Schedule" back="/f/bookings"><ErrorBox msg={error || 'This booking could not be found.'} /></Screen>;
  const { b, shifts } = data;
  const st = statusOf(b, today);
  const now = Date.now();
  const originals = shifts.filter(s => !s.replacement_of);
  const repOf = new Map<string, any>(shifts.filter(s => s.replacement_of).map(s => [s.replacement_of, s]));
  const unused = originals.filter(s => s.status === 'scheduled' && Date.parse(s.start_at) > now).length;
  const firstUnused = originals.find(s => s.status === 'scheduled' && Date.parse(s.start_at) > now);
  const canCancel = b.status === 'active' && b.end_date >= today;

  async function cancel() {
    setBusy(true); setErr(null);
    try {
      const r = await rpc<{ days: number; refund: number }>('cancel_booking', { p_booking: id });
      toast(r.days ? `Booking cancelled. ${r.days} unused days, ${inr(r.refund)} to refund` : 'Booking cancelled');
      setConfirm(false); setBusy(false); setTick(t => t + 1);
    } catch (x: any) { setErr(x.message); setBusy(false); setConfirm(false); }
  }

  const row = (s: any) => {
    const rep = repOf.get(s.id);
    const d = s.shift_date;
    const [label, tone] =
      s.status === 'completed' ? ['Visit recorded', 'ok'] :
      s.status === 'checked_in' ? ['On shift now', 'ok'] :
      s.status === 'missed' || s.status === 'reassigned' ? [rep ? `Replaced by ${firstName(rep.caregiver?.name)}` : 'Missed', 'bad'] :
      Date.parse(s.start_at) < now ? ['Due now', 'warn'] : ['Upcoming', undefined];
    return (
      <div key={s.id} className="li" aria-current={d === today ? 'date' : undefined}>
        <span className="li-t"><b>{dayLabel(d)}{d === today ? ' (today)' : ''}</b>
          <span>{time(s.start_at)} to {time(s.end_at)}, {firstName((rep && s.status !== 'completed' ? rep : s).caregiver?.name)}</span></span>
        <Pill tone={tone as any}>{label}</Pill>
      </div>
    );
  };

  return (
    <Screen title="Schedule" sub={`${parentLabel(b.parent)} with ${b.caregiver?.name}`} back="/f/bookings" backLabel="Bookings">
      <div className="stack-lg">
        <div className="panel pad">
          <div className="row">
            <Avatar text={b.caregiver?.initials || '?'} tone="brand" />
            <div className="grow"><b className="strong">{b.caregiver?.name}</b>
              <div className="t-sm muted">{b.shift_hours}-hour shifts, {shortDate(b.start_date)} to {shortDate(b.end_date)}</div></div>
            <Pill tone={st.tone}>{st.t}</Pill>
          </div>
          <div style={{ marginTop: 12 }}>
            <div className="kv"><span>Care, {b.days} days at {inr(b.day_rate)}</span><span className="num">{inr(b.day_rate * b.days)}</span></div>
            <div className="kv"><span>KinCare membership, 1 month</span><span className="num">{inr(b.membership_fee)}</span></div>
            <div className="kv"><span><b>Total paid</b></span><span className="num"><b>{inr(b.total_amount)}</b></span></div>
          </div>
        </div>

        <section className="section" aria-labelledby="days-h">
          <div className="sec-head"><h2 id="days-h">Day by day</h2><span className="t-sm muted">{originals.length} {originals.length === 1 ? 'day' : 'days'}</span></div>
          <div className="panel flush">
            {originals.length ? originals.map(row) : <div className="pad"><p className="t-sm muted">No days left on this booking.</p></div>}
          </div>
          {b.status === 'cancelled' && <p className="note"><Icon name="info" size="sm" /><span>This booking was cancelled. Days that had not started were removed; past visits stay in your record.</span></p>}
        </section>

        {canCancel && (
          <section className="section" aria-labelledby="cx-h">
            <div className="sec-head"><h2 id="cx-h">Cancel booking</h2></div>
            <div className="panel pad danger-zone">
              <p className="t-sm muted">Days that have not started are cancelled and {firstName(b.caregiver?.name)} is told. A shift already under way finishes as normal.
                {unused > 0 && <> {unused} unused {unused === 1 ? 'day' : 'days'}: {inr(unused * b.day_rate)} refunded; the membership is not refunded.</>}</p>
              <ErrorBox msg={err} />
              <button className="btn danger-outline" style={{ marginTop: 16 }} onClick={() => setConfirm(true)}>Cancel this booking</button>
            </div>
          </section>
        )}
      </div>
      <Confirm open={confirm} tone="danger" busy={busy} title="Cancel this booking?"
        body={<>{b.start_date > today ? `This booking has not started, so all ${unused} days are cancelled.`
          : firstUnused ? `${parentLabel(b.parent)} will have no caregiver from ${dayLabel(firstUnused.shift_date)}.` : `No days are left to cancel.`}
          {unused > 0 && ` ${inr(unused * b.day_rate)} for ${unused} unused ${unused === 1 ? 'day' : 'days'} is refunded (simulated: no money moves).`}</>}
        confirmLabel="Cancel booking" busyLabel="Cancelling" cancelLabel="Keep booking" onConfirm={cancel} onClose={() => setConfirm(false)} />
    </Screen>
  );
}
