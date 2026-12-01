import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { q, rpc, supabase } from '../../lib/supabase';
import { useLive, withSweep } from '../../lib/hooks';
import { addDays, dayNum, firstName, inr, istDateOf, minutesLeft, parentLabel, time, todayIST, weekday } from '../../lib/format';
import Icon from '../../components/Icon';
import { Avatar, ErrorBox, Pill } from '../../components/ui';
import { Screen, ScreenLoading } from '../../components/layout';

/** FR9 and more: the Care Operations head's live view. The four BRD measures come from the kpis() function;
 *  everything else is worked out here from rows the admin can already read (user-test data left out). */
async function load() {
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const until = new Date(Date.now() + 864e5).toISOString();
  const [k, parents, uat, cgs, shifts, visits, alerts, bookings] = await Promise.all([
    rpc<any>('kpis'),
    q<any[]>(supabase.from('parents').select('id, family_id, name, relation, pin_code')),
    supabase.from('uat_sessions').select('user_id').then(r => (r.data ?? []) as any[]),
    q<any[]>(supabase.from('caregivers').select('id, name, initials, area, pin_code, verified, id_checked, police_checked, training_done, rate_12, created_by')),
    q<any[]>(supabase.from('shifts').select('id, parent_id, caregiver_id, shift_date, start_at, end_at, status, replacement_of').gte('start_at', since).lte('start_at', until)),
    q<any[]>(supabase.from('visits').select('shift_id, caregiver_id, parent_id, check_in_at, photo_path, lat').gte('check_in_at', since)),
    q<any[]>(supabase.from('alerts').select('id, type, level, parent_id, shift_id, raised_at, due_by, resolved_at, replacement_shift_id').gte('raised_at', since).order('raised_at', { ascending: false })),
    q<any[]>(supabase.from('bookings').select('id, parent_id, caregiver_id, total_amount, membership_fee, status, rating, created_at, start_date, end_date')),
  ]);
  const testFam = new Set(uat.map(u => u.user_id).filter(Boolean));
  const real = parents.filter(p => !testFam.has(p.family_id));
  const ok = new Set(real.map(p => p.id));
  const keep = (r: any) => ok.has(r.parent_id);
  return { k, parents: real, cgs: cgs.filter(c => !testFam.has(c.created_by)), shifts: shifts.filter(keep), visits: visits.filter(keep), alerts: alerts.filter(keep), bookings: bookings.filter(keep) };
}

type D = Awaited<ReturnType<typeof load>>;
const city = (pin?: string) => (pin?.startsWith('7') ? 'Kolkata' : pin?.startsWith('6') ? 'Chennai' : 'Other');
const pctOf = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

/* ---------- small charts, plain SVG ---------- */
function Ring({ pct, target, tone, children }: { pct: number | null; target: number; tone: 'ok' | 'warn' | 'none'; children: ReactNode }) {
  const r = 34, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct ?? 0));
  const ta = (target / 100) * 2 * Math.PI - Math.PI / 2;
  return (
    <div className="ring">
      <svg viewBox="0 0 84 84" aria-hidden="true">
        <circle cx="42" cy="42" r={r} className="ring-bg" />
        <circle cx="42" cy="42" r={r} className={'ring-fg ' + tone} strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 42 42)" />
        <line x1={42 + 28 * Math.cos(ta)} y1={42 + 28 * Math.sin(ta)} x2={42 + 40 * Math.cos(ta)} y2={42 + 40 * Math.sin(ta)} className="ring-target" />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

function Columns({ days }: { days: { d: string; done: number; missed: number; upcoming: number }[] }) {
  const W = 700, H = 210, top = 14, bottom = 34, left = 26;
  const max = Math.max(2, ...days.map(x => x.done + x.missed + x.upcoming));
  const step = Math.max(1, Math.ceil(max / 4)), ymax = step * 4;
  const bw = (W - left) / days.length, y = (v: number) => top + (H - top - bottom) * (1 - v / ymax);
  const today = todayIST();
  return (
    <svg className="cols-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Visits per day for the last 14 days">
      {[0, 1, 2, 3, 4].map(i => <g key={i}><line x1={left} x2={W} y1={y(i * step)} y2={y(i * step)} className="grid" /><text x={left - 8} y={y(i * step) + 4} className="ax" textAnchor="end">{i * step}</text></g>)}
      {days.map((x, i) => {
        const cx = left + i * bw + bw * 0.2, w = bw * 0.6;
        const h1 = y(0) - y(x.done), h2 = y(0) - y(x.missed), h3 = y(0) - y(x.upcoming);
        const isT = x.d === today;
        return (
          <g key={x.d}>
            <title>{`${weekday(x.d)} ${dayNum(x.d)}: ${x.done} visited, ${x.missed} missed${x.upcoming ? `, ${x.upcoming} still to come` : ''}`}</title>
            {isT && <rect x={left + i * bw + 2} y={top - 6} width={bw - 4} height={H - top - bottom + 8} rx="8" className="today-band" />}
            <rect x={cx} y={y(x.done)} width={w} height={h1} rx="3" className="b-done" style={{ animationDelay: `${i * 25}ms` }} />
            <rect x={cx} y={y(x.done) - h2} width={w} height={h2} rx="3" className="b-miss" style={{ animationDelay: `${i * 25}ms` }} />
            <rect x={cx} y={y(x.done) - h2 - h3} width={w} height={h3} rx="3" className="b-up" />
            <text x={cx + w / 2} y={H - 18} className={'ax' + (isT ? ' strong' : '')} textAnchor="middle">{weekday(x.d).slice(0, 2)}</text>
            <text x={cx + w / 2} y={H - 4} className={'ax' + (isT ? ' strong' : '')} textAnchor="middle">{dayNum(x.d)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Donut({ parts }: { parts: { label: string; n: number; cls: string }[] }) {
  const total = parts.reduce((s, p) => s + p.n, 0), r = 44, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg viewBox="0 0 110 110" aria-hidden="true">
          <circle cx="55" cy="55" r={r} className="ring-bg" style={{ strokeWidth: 14 }} />
          {total > 0 && parts.filter(p => p.n).map(p => { const len = (p.n / total) * c; const el = <circle key={p.label} cx="55" cy="55" r={r} className={'seg ' + p.cls} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-off} transform="rotate(-90 55 55)" />; off += len; return el; })}
        </svg>
        <div className="ring-in"><b>{total}</b><span>shifts</span></div>
      </div>
      <ul className="legend-list">{parts.map(p => <li key={p.label}><i className={p.cls} /><span>{p.label}</span><b className="num">{p.n}</b></li>)}</ul>
    </div>
  );
}

const Stat = ({ icon, label, value, sub, tone, to }: { icon: string; label: string; value: ReactNode; sub: ReactNode; tone?: 'bad' | 'ok' | 'warn'; to?: string }) => {
  const body = <><span className={'st-ic ' + (tone || '')}><Icon name={icon} size="sm" /></span><span className="st-t"><span className="st-l">{label}</span><b className="num">{value}</b><span className="st-s">{sub}</span></span></>;
  return to ? <Link className="panel stat-tile link" to={to}>{body}<Icon name="chev" size="sm" className="ic-sm chev" /></Link> : <div className="panel stat-tile">{body}</div>;
};

function KpiCard({ title, value, unit, pct, target, targetLabel, note, lowerIsBetter, ring }: { title: string; value: string; unit?: string; pct: number | null; target: number; targetLabel: string; note: string; lowerIsBetter?: boolean; ring: ReactNode }) {
  const good = pct == null ? null : lowerIsBetter ? pct <= target : pct >= target;
  return (
    <article className="panel kpi2">
      <Ring pct={pct} target={target} tone={good == null ? 'none' : good ? 'ok' : 'warn'}>{ring}</Ring>
      <div className="kpi2-t">
        <h3>{title}</h3>
        <div className="kpi2-v num">{value}{unit && <small> {unit}</small>}</div>
        <div className="kpi2-f">{good == null ? <Pill>No data yet</Pill> : good ? <Pill tone="ok" dot>On target</Pill> : <Pill tone="warn" dot>Below target</Pill>}<span>Target {targetLabel}</span></div>
        <p className="k-note">{note}</p>
      </div>
    </article>
  );
}

export default function Kpis() {
  const { data, loading, error } = useLive(() => withSweep(load), [], 20000);
  if (loading && !data) return <ScreenLoading title="Care operations" blocks={[90, 160, 260, 260]} />;
  if (!data) return <Screen title="Care operations" wide><ErrorBox msg={error || 'Could not load the dashboard.'} /></Screen>;
  const { k, parents, cgs, shifts, visits, alerts, bookings } = data;
  const today = todayIST(), now = Date.now();
  const pById = new Map(parents.map(p => [p.id, p])), cgById = new Map(cgs.map(c => [c.id, c])), shById = new Map(shifts.map(s => [s.id, s]));

  // The four BRD measures
  const rep = pctOf(k.replaced_in_time ?? 0, k.no_shows ?? 0), full = pctOf(k.visits_full ?? 0, k.visits_due ?? 0), renew = pctOf(k.families_renewed ?? 0, k.families_first_block ?? 0);
  const mins = k.alert_minutes;

  // Today
  const todays = shifts.filter(s => s.shift_date === today && s.status !== 'reassigned');
  const tDone = todays.filter(s => s.status === 'completed').length, tOn = todays.filter(s => s.status === 'checked_in').length;
  const tMiss = todays.filter(s => s.status === 'missed').length;
  const tDue = todays.filter(s => s.status === 'scheduled' && Date.parse(s.start_at) <= now).length;
  const tUp = todays.filter(s => s.status === 'scheduled' && Date.parse(s.start_at) > now).length;
  const onShift = shifts.filter(s => s.status === 'checked_in').length;

  // 14-day trend
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map(d => {
    const ds = shifts.filter(s => s.shift_date === d && !(s.status === 'reassigned' && s.replacement_of));
    return { d, done: ds.filter(s => ['completed', 'checked_in'].includes(s.status)).length, missed: ds.filter(s => ['missed', 'reassigned'].includes(s.status)).length, upcoming: d === today ? ds.filter(s => s.status === 'scheduled').length : 0 };
  });
  const tot14 = days.reduce((a, x) => ({ done: a.done + x.done, missed: a.missed + x.missed }), { done: 0, missed: 0 });

  // Alert response
  const assigned = alerts.filter(a => a.type === 'no_show' && a.replacement_shift_id && a.resolved_at).map(a => Math.max(0, Math.round((Date.parse(a.resolved_at) - Date.parse(a.raised_at)) / 60000)));
  const med = median(assigned), best = assigned.length ? Math.min(...assigned) : null;
  const sos = alerts.filter(a => a.type === 'sos').length, open = alerts.filter(a => !a.resolved_at);

  // Caregivers
  const perf = cgs.filter(c => c.verified).map(c => {
    const vs = visits.filter(v => v.caregiver_id === c.id);
    const onTime = vs.filter(v => { const s = shById.get(v.shift_id); return s && Date.parse(v.check_in_at) <= Date.parse(s.start_at) + 15 * 60000; }).length;
    const missed = shifts.filter(s => s.caregiver_id === c.id && ['missed', 'reassigned'].includes(s.status) && !s.replacement_of).length;
    const ratings = bookings.filter(b => b.caregiver_id === c.id && b.rating).map(b => b.rating);
    return { c, visits: vs.length, onTime: pctOf(onTime, vs.length), missed, reliab: pctOf(vs.length, vs.length + missed), rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null, now: shifts.some(s => s.caregiver_id === c.id && s.status === 'checked_in') };
  }).sort((a, b) => b.visits - a.visits || (b.reliab ?? 0) - (a.reliab ?? 0));
  const waiting = cgs.filter(c => !c.verified);

  // Business (checkout is simulated)
  const live = bookings.filter(b => b.status !== 'cancelled');
  const recent = live.filter(b => Date.parse(b.created_at) > now - 30 * 864e5);
  const booked = recent.reduce((s, b) => s + Number(b.total_amount), 0), members = recent.reduce((s, b) => s + Number(b.membership_fee), 0);
  const active = live.filter(b => b.start_date <= today && b.end_date >= today);
  const cities = ['Chennai', 'Kolkata'].map(cn => ({ cn, families: new Set(parents.filter(p => city(p.pin_code) === cn).map(p => p.family_id)).size, cgs: cgs.filter(c => c.verified && city(c.pin_code) === cn).length, active: active.filter(b => city(pById.get(b.parent_id)?.pin_code) === cn).length }));
  const allR = bookings.filter(b => b.rating).map(b => b.rating), avgR = allR.length ? allR.reduce((a, b) => a + b, 0) / allR.length : null;

  return (
    <Screen title="Care operations" sub={<>Live view of every family, caregiver and visit. <span className="live-dot" aria-hidden="true" />Updated {time(new Date())}</>} wide>
      <div className="dash">
        <ErrorBox msg={error} />
        <div className="dash-stats">
          <Stat icon="bell" label="Open alerts" value={open.length} sub={open.length ? `${open.filter(a => a.type === 'sos').length} SOS, ${open.filter(a => a.type === 'no_show').length} missed visits` : 'All handled'} tone={open.length ? 'bad' : 'ok'} to="/k" />
          <Stat icon="escal" label="Escalated" value={k.escalations ?? 0} sub={k.escalations ? 'Replacement also missed' : 'Nothing escalated'} tone={k.escalations ? 'bad' : undefined} to="/a/escalations" />
          <Stat icon="users" label="Caregivers on shift now" value={onShift} sub={`${cgs.filter(c => c.verified).length} verified on KinCare`} tone="ok" />
          <Stat icon="cal" label="Visits today" value={`${tDone + tOn} of ${todays.length}`} sub={tMiss ? `${tMiss} missed and being replaced` : tDue ? `${tDue} due, not checked in yet` : `${tUp} still to start`} tone={tMiss ? 'warn' : undefined} />
        </div>

        <section aria-labelledby="brd-h">
          <div className="dash-h"><h2 id="brd-h">Success measures from the BRD</h2><span>Last 30 days, calculated in the database</span></div>
          <div className="dash-kpis">
            <KpiCard title="Minutes from a missed shift to the family alert" value={mins == null ? '–' : String(mins)} unit={mins == null ? '' : 'min'} lowerIsBetter
              pct={mins == null ? null : Math.min(100, (mins / 60) * 100)} target={50} targetLabel="30 min or less" ring={<><b>{mins ?? '–'}</b><span>min</span></>}
              note={`Alert fires ${k.no_show_minutes} min after a shift starts with no check-in.`} />
            <KpiCard title="Missed shifts replaced within 4 hours" value={`${k.replaced_in_time} of ${k.no_shows}`} pct={rep} target={90} targetLabel="90%" ring={<><b>{rep ?? '–'}</b><span>%</span></>}
              note={med == null ? 'No replacements yet.' : `Median ${med} min from alert to a caregiver assigned.`} />
            <KpiCard title="Visits with check-in, photo and task log" value={`${k.visits_full} of ${k.visits_due}`} pct={full} target={95} targetLabel="95%" ring={<><b>{full ?? '–'}</b><span>%</span></>}
              note="Location, door photo and ticked tasks on every visit." />
            <KpiCard title="Families renewing after the first block" value={`${k.families_renewed} of ${k.families_first_block}`} pct={renew} target={60} targetLabel="60% in 12 months" ring={<><b>{renew ?? '–'}</b><span>%</span></>}
              note={avgR ? `Average caregiver rating ${avgR.toFixed(1)} of 5.` : 'No ratings yet.'} />
          </div>
        </section>

        <div className="dash-grid">
          <section className="panel dash-card span-8" aria-labelledby="trend-h">
            <div className="dc-h"><div><h2 id="trend-h">Visits, last 14 days</h2><p>{tot14.done} visited, {tot14.missed} missed: {pctOf(tot14.done, tot14.done + tot14.missed) ?? 100}% attended</p></div>
              <div className="chart-key"><span><i className="b-done" />Visited</span><span><i className="b-miss" />Missed</span><span><i className="b-up" />To come today</span></div></div>
            <Columns days={days} />
          </section>
          <section className="panel dash-card span-4" aria-labelledby="today-h">
            <div className="dc-h"><div><h2 id="today-h">Today’s shifts</h2><p>{todays.length ? `${todays.length} parents booked for today` : 'No shifts today'}</p></div></div>
            <Donut parts={[{ label: 'Visit complete', n: tDone, cls: 'p-done' }, { label: 'Caregiver with parent', n: tOn, cls: 'p-on' }, { label: 'Due, no check-in yet', n: tDue, cls: 'p-due' }, { label: 'Missed', n: tMiss, cls: 'p-miss' }, { label: 'Starts later', n: tUp, cls: 'p-up' }]} />
          </section>

          <section className="panel dash-card span-8 flush" aria-labelledby="al-h">
            <div className="dc-h pad"><div><h2 id="al-h">Recent alerts</h2><p>{alerts.length} in 30 days: {alerts.length - sos} missed visits, {sos} SOS</p></div><Link className="btn secondary sm" to="/k">Open alert queue</Link></div>
            {alerts.length === 0 ? <p className="pad t-sm muted">No alerts in the last 30 days.</p> : (
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>Alert</th><th>Parent</th><th>Raised</th><th>Outcome</th></tr></thead>
                <tbody>{alerts.slice(0, 6).map(a => {
                  const p = pById.get(a.parent_id), s = shById.get(a.shift_id), r = shById.get(a.replacement_shift_id);
                  const m = a.resolved_at ? Math.round((Date.parse(a.resolved_at) - Date.parse(a.raised_at)) / 60000) : null;
                  return <tr key={a.id}>
                    <td>{a.type === 'sos' ? <Pill tone="bad" dot>SOS</Pill> : a.level === 'escalated' ? <Pill tone="bad" dot>Escalated</Pill> : <Pill tone="warn" dot>Missed visit</Pill>}</td>
                    <td><b>{parentLabel(p) || 'Parent'}</b><span className="sub">{s ? `${firstName(cgById.get(s.caregiver_id)?.name)} due ${time(s.start_at)}` : city(p?.pin_code)}</span></td>
                    <td className="num">{time(a.raised_at)}<span className="sub">{istDateOf(a.raised_at) === today ? 'Today' : `${weekday(a.raised_at)} ${dayNum(a.raised_at)}`}</span></td>
                    <td>{!a.resolved_at ? <span className="out bad">Open{a.due_by ? `, ${minutesLeft(a.due_by)}` : ''}</span>
                      : r ? <span className="out ok">{firstName(cgById.get(r.caregiver_id)?.name)} sent in {m} min</span>
                        : <span className="out">Handled in {m} min</span>}</td>
                  </tr>;
                })}</tbody>
              </table></div>
            )}
          </section>
          <section className="panel dash-card span-4" aria-labelledby="resp-h">
            <div className="dc-h"><div><h2 id="resp-h">Response speed</h2><p>From alert to a replacement assigned</p></div></div>
            <div className="big-num"><b className="num">{med ?? '–'}</b><span>min median</span></div>
            <div className="mini-stats">
              <div><b className="num">{best ?? '–'}{best != null && <small> min</small>}</b><span>Fastest</span></div>
              <div><b className="num">{assigned.length}</b><span>Replacements</span></div>
              <div><b className="num">4 h</b><span>BRD limit</span></div>
            </div>
            <div className="callout brand" style={{ marginTop: 14 }}><Icon name="shield" /><div>Every replacement is a verified caregiver who is free for the rest of the block.</div></div>
          </section>

          <section className="panel dash-card span-8 flush" aria-labelledby="cg-h">
            <div className="dc-h pad"><div><h2 id="cg-h">Caregiver performance</h2><p>Verified caregivers, last 30 days. On time = checked in within 15 min of the start.</p></div><Link className="btn secondary sm" to="/k/caregivers">Manage</Link></div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Caregiver</th><th className="r">Visits</th><th>On time</th><th className="r">Missed</th><th className="r">Rating</th></tr></thead>
              <tbody>{perf.slice(0, 7).map(x => (
                <tr key={x.c.id}>
                  <td><div className="who-cell"><Avatar text={x.c.initials} size="sm" tone="brand" /><span><b>{x.c.name}{x.now && <span className="on-now">On shift</span>}</b><span className="sub">{x.c.area || city(x.c.pin_code)}, {inr(x.c.rate_12)} a day</span></span></div></td>
                  <td className="r num">{x.visits}</td>
                  <td>{x.onTime == null ? <span className="sub">–</span> : <div className="meter"><i style={{ width: `${x.onTime}%` }} className={x.onTime < 80 ? 'warn' : ''} /><span className="num">{x.onTime}%</span></div>}</td>
                  <td className={'r num' + (x.missed ? ' bad-t' : '')}>{x.missed}</td>
                  <td className="r num">{x.rating ? <>★ {x.rating.toFixed(1)}</> : <span className="sub">–</span>}</td>
                </tr>))}</tbody>
            </table></div>
          </section>
          <section className="panel dash-card span-4" aria-labelledby="net-h">
            <div className="dc-h"><div><h2 id="net-h">Network</h2><p>Families and verified caregivers by city</p></div></div>
            {cities.map(c => (
              <div key={c.cn} className="city-row">
                <div className="city-h"><b>{c.cn}</b><span>{c.active} active {c.active === 1 ? 'block' : 'blocks'}</span></div>
                <div className="city-bars"><span><i style={{ width: `${Math.min(100, c.families * 25)}%` }} />{c.families} {c.families === 1 ? 'family' : 'families'}</span><span><i className="alt" style={{ width: `${Math.min(100, c.cgs * 20)}%` }} />{c.cgs} caregivers</span></div>
              </div>
            ))}
            <div className="dash-sub-h">Waiting on checks <Pill tone="warn">{waiting.length}</Pill></div>
            {waiting.length === 0 ? <p className="t-sm muted">Everyone is verified.</p> : waiting.slice(0, 4).map(c => (
              <div key={c.id} className="wait-row"><span>{c.name}</span><span className="sub">{[!c.id_checked && 'ID', !c.police_checked && 'police', !c.training_done && 'training'].filter(Boolean).join(', ')} pending</span></div>
            ))}
          </section>

          <section className="panel dash-card span-12" aria-labelledby="biz-h">
            <div className="dc-h"><div><h2 id="biz-h">Bookings</h2><p>Last 30 days. Checkout is simulated in this prototype, so no money has moved.</p></div></div>
            <div className="biz">
              <div><span>Booked value</span><b className="num">{inr(booked)}</b><small>{recent.length} {recent.length === 1 ? 'booking' : 'bookings'}</small></div>
              <div><span>Membership income</span><b className="num">{inr(members)}</b><small>₹1,999 a month per family</small></div>
              <div><span>Average booking</span><b className="num">{recent.length ? inr(booked / recent.length) : '–'}</b><small>14+ days of care</small></div>
              <div><span>Active care blocks</span><b className="num">{active.length}</b><small>{new Set(active.map(b => b.parent_id)).size} parents covered today</small></div>
              <div><span>Average rating</span><b className="num">{avgR ? `★ ${avgR.toFixed(1)}` : '–'}</b><small>{allR.length} rated {allR.length === 1 ? 'block' : 'blocks'}</small></div>
            </div>
          </section>
        </div>
      </div>
    </Screen>
  );
}
