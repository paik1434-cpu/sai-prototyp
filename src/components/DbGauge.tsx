import { animate } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { THRESHOLD } from '../store/mock';
import { dbColor, dbWord } from '../lib/db';

/** 원형 dB 게이지 — 레퍼런스의 스마트 플러그 링을 소음 크기로 바꿈 */
/** 21st.dev 'Number Ticker' 패턴: 값이 바뀌면 스프링으로 굴러가요 */
export function useTicker(value: number) {
  const [v, setV] = useState(value);
  const cur = useRef(value);
  useEffect(() => {
    const c = animate(cur.current, value, { type: 'spring', stiffness: 120, damping: 18, onUpdate: (x) => { cur.current = x; setV(x); } });
    return () => c.stop();
  }, [value]);
  return v;
}

export function DbGauge({ db: target, size = 280, label = '지금 우리 집' }: { db: number; size?: number; label?: string }) {
  const live = useTicker(target);
  const db = Math.round(live);
  const min = 20, max = 70;
  const r = size / 2 - 22;
  const c = size / 2;
  const start = 135, sweep = 270;
  const angOf = (v: number) => start + (sweep * (Math.min(max, Math.max(min, v)) - min)) / (max - min);
  const pt = (a: number, rr = r) => [c + rr * Math.cos((a * Math.PI) / 180), c + rr * Math.sin((a * Math.PI) / 180)];
  const arc = (a0: number, a1: number, rr = r) => {
    const [x0, y0] = pt(a0, rr), [x1, y1] = pt(a1, rr);
    return `M ${x0} ${y0} A ${rr} ${rr} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const ticks = Array.from({ length: 28 }, (_, i) => start + (sweep * i) / 27);
  const [tx, ty] = pt(angOf(THRESHOLD), r + 16);
  const col = dbColor(db);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label} ${db}dB, ${dbWord(db)}`}>
      <defs>
        <linearGradient id="gauge-grad" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#8FC7B1" />
          <stop offset="55%" stopColor="#C9B8F5" />
          <stop offset="100%" stopColor="#FF8A3D" />
        </linearGradient>
      </defs>
      {ticks.map((a, i) => {
        const [x0, y0] = pt(a, r - 26), [x1, y1] = pt(a, r - 18);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#3a3d44" strokeWidth={2} strokeLinecap="round" />;
      })}
      <path d={arc(start, start + sweep)} stroke="#25282d" strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d={arc(start, angOf(live))} stroke="url(#gauge-grad)" strokeWidth={16} fill="none" strokeLinecap="round" />
      <circle cx={pt(angOf(live))[0]} cy={pt(angOf(live))[1]} r={13} fill="#fff" />
      <circle cx={pt(angOf(live))[0]} cy={pt(angOf(live))[1]} r={6} fill={col} />
      <circle cx={tx} cy={ty} r={4} fill="#8A8D93" />
      <text x={c} y={c - size * 0.13} textAnchor="middle" fill="#8A8D93" fontSize={Math.max(14, size * 0.065)}>{label}</text>
      <text x={c} y={c + size * 0.08} textAnchor="middle" fill="#fff" fontSize={size * 0.27} fontWeight={700} className="num">{db}</text>
      <text x={c} y={c + size * 0.2} textAnchor="middle" fill={col} fontSize={Math.max(14, size * 0.07)} fontWeight={700}>dB · {dbWord(db)}</text>
      <text x={c} y={size - 14} textAnchor="middle" fill="#8A8D93" fontSize={Math.max(14, size * 0.055)}>기준 {THRESHOLD}dB</text>
    </svg>
  );
}
