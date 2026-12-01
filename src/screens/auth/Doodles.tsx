import { useEffect, useState } from 'react';

/** Hand-drawn scene for the sign-in panel: a daughter's phone in Singapore, a paper plane to Chennai,
 *  Amma's house with a heart, a ticking clock and chai. Purely decorative. */
export function Doodles() {
  return (
    <svg className="doodles" viewBox="0 0 240 1000" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <path id="flight" d="M150 200 C 240 260, 10 300, 100 390 S 230 530, 120 600 S 20 690, 120 752" />
      </defs>

      {/* Singapore: a few towers and the daughter's phone pinging */}
      <g className="dd-g" style={{ ['--d' as any]: '0s' }}>
        <path className="dd" pathLength={1} d="M24 168 v-34 h18 v34 M48 168 v-58 h16 v58 M70 168 v-44 l10 -9 l10 9 v44 M96 168 v-26 h20 v26 M14 168 h112" />
        <text className="dd-label" x="20" y="192">Singapore</text>
      </g>
      <g className="dd-g" style={{ ['--d' as any]: '.3s' }}>
        <g transform="rotate(-9 182 96)">
          <rect className="dd" pathLength={1} x="152" y="38" width="60" height="112" rx="12" />
          <path className="dd" pathLength={1} d="M172 48 h20" />
          <rect className="dd fill-soft" pathLength={1} x="160" y="68" width="44" height="24" rx="6" />
          <path className="dd accent" pathLength={1} d="M169 80 l5 5 l9 -10" />
          <path className="dd" pathLength={1} d="M162 104 h40 M162 116 h26" />
        </g>
        <circle className="ping" cx="182" cy="90" r="36" />
        <circle className="ping p2" cx="182" cy="90" r="36" />
      </g>

      {/* the trip home */}
      <use href="#flight" className="flight" />
      <g className="plane">
        <path d="M-13 -7 L14 0 L-13 7 L-6 0 Z M-6 0 L14 0" />
        <animateMotion dur="8s" repeatCount="indefinite" rotate="auto"><mpath href="#flight" /></animateMotion>
      </g>

      {/* clock */}
      <g className="dd-g" style={{ ['--d' as any]: '.6s' }}>
        <circle className="dd" pathLength={1} cx="52" cy="500" r="28" />
        <path className="dd" pathLength={1} d="M52 476 v5 M52 519 v5 M28 500 h5 M71 500 h5" />
        <line className="hand min" x1="52" y1="500" x2="52" y2="480" />
        <line className="hand hr" x1="52" y1="500" x2="66" y2="500" />
        <circle cx="52" cy="500" r="2.6" className="dot" />
      </g>

      {[[30, 250, 0], [214, 330, 1.2], [200, 470, .6], [26, 640, 1.8], [214, 650, .9], [110, 290, 2.4], [70, 980, 1.4]].map(([x, y, d], i) => (
        <path key={i} className="spark" style={{ animationDelay: `${d}s` }} d={`M${x} ${y - 8} Q${x} ${y} ${x + 8} ${y} Q${x} ${y} ${x} ${y + 8} Q${x} ${y} ${x - 8} ${y} Q${x} ${y} ${x} ${y - 8} Z`} />
      ))}

      {/* Chennai: Amma's house */}
      <g className="dd-g" style={{ ['--d' as any]: '.9s' }}>
        <path className="dd" pathLength={1} d="M66 900 v-78 l54 -42 l54 42 v78 Z" />
        <path className="dd" pathLength={1} d="M54 830 l66 -52 l66 52" />
        <path className="dd" pathLength={1} d="M106 900 v-40 q14 -11 28 0 v40" />
        <circle className="dot" cx="129" cy="882" r="2.3" />
        <rect className="dd" pathLength={1} x="78" y="838" width="20" height="20" rx="3" />
        <rect className="dd" pathLength={1} x="142" y="838" width="20" height="20" rx="3" />
        <path className="dd" pathLength={1} d="M24 900 h192" />
        {[0, 1, 2, 3, 4].map(i => <circle key={i} className="kolam" style={{ animationDelay: `${1.6 + i * .12}s` }} cx={84 + i * 18} cy="920" r="2.4" />)}
        <path className="dd" pathLength={1} d="M84 920 q9 -11 18 0 q9 11 18 0 q9 -11 18 0 q9 11 18 0" />
        <text className="dd-label" x="92" y="954">Chennai</text>
      </g>
      <g className="dd-g sway" style={{ ['--d' as any]: '1.2s' }}>
        <path className="dd" pathLength={1} d="M188 900 l5 -24 h28 l5 24 Z" />
        <path className="dd leaf" pathLength={1} d="M207 876 v-24 M207 864 q-13 -5 -15 -16 q11 2 15 11 M207 858 q11 -6 16 -18 q-11 3 -16 13" />
      </g>
      <path className="heart" d="M196 776 c -10 -12 -28 -2 -19 13 c 4 8 19 16 19 16 s 15 -8 19 -16 c 9 -15 -9 -25 -19 -13 z" />
      <g className="pin-drop">
        <path className="pin" d="M120 700 c -11 0 -19 8 -19 19 c 0 14 19 30 19 30 s 19 -16 19 -30 c 0 -11 -8 -19 -19 -19 z" />
        <circle cx="120" cy="719" r="5.5" className="pin-hole" />
      </g>

      {/* chai */}
      <g className="dd-g" style={{ ['--d' as any]: '1.4s' }}>
        <path className="dd" pathLength={1} d="M8 862 h40 l-4 32 q-2 8 -9 8 h-14 q-7 0 -9 -8 Z" />
        <path className="dd" pathLength={1} d="M47 870 q12 0 10 10 q-1 9 -12 8" />
        <path className="steam" d="M20 852 q-6 -8 0 -16 q6 -8 0 -16" />
        <path className="steam s2" d="M34 852 q-6 -8 0 -16 q6 -8 0 -16" />
      </g>
    </svg>
  );
}

const PINGS = [
  { t: 'Lakshmi checked in', s: '8:04 am, at the door' },
  { t: 'Morning medicines', s: 'Done at 8:20 am' },
  { t: 'Breakfast', s: 'Done at 8:45 am' },
  { t: 'BP 128/84, sugar 132', s: 'Recorded at 10:30 am' },
  { t: 'Short walk', s: 'Done at 11:05 am' },
];

/** A notification that cycles through Amma's morning, next to the visit card. */
export function PingChip() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setI(x => (x + 1) % PINGS.length), 2800);
    return () => clearInterval(id);
  }, []);
  const p = PINGS[i];
  return (
    <div className="ping-chip" aria-hidden="true">
      <span className="pc-ic">✓</span>
      <span key={i} className="pc-t"><b>{p.t}</b><small>{p.s}</small></span>
    </div>
  );
}
