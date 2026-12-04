import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import unitAnchors from '../data/unit.json';
import { ROOM_LABEL, type Room } from '../store/mock';
import { dbColor } from '../lib/db';
import { ROOMS, unitRooms } from '../lib/unitData';

const A = unitAnchors as Record<Room, [number, number]>;
export const UNIT_SRC = `${import.meta.env.BASE_URL}renders/unit.webp`;
export const UNIT_ENTER = `${import.meta.env.BASE_URL}renders/unit_enter.webm`;

/** 블렌더 렌더(아이소메트릭 단면)에 구역별 dB 핀을 얹은 집 보기 */
export function UnitStage({ unit, hourIdx, room, onRoom, chip, big = false, intro = false, onIntroEnd }: {
  unit: string; hourIdx: number; room: Room; onRoom: (r: Room) => void; chip?: string; big?: boolean;
  /** 열릴 때 블렌더 진입 영상(카메라 무빙 · 벽이 솟고 가구가 떨어짐)을 한 번 재생 */
  intro?: boolean;
  onIntroEnd?: () => void;
}) {
  const [ready, setReadyRaw] = useState(!intro);
  const endRef = useRef(onIntroEnd); endRef.current = onIntroEnd;
  const setReady = (v: boolean) => { setReadyRaw((was) => { if (!was && v) setTimeout(() => endRef.current?.(), 0); return v; }); };
  useEffect(() => { if (!intro) return; const id = setTimeout(() => setReady(true), 4200); return () => clearTimeout(id); }, [intro]);
  const data = unitRooms(unit);
  const dbs = Object.fromEntries(ROOMS.map((r) => [r, data[r][hourIdx]])) as Record<Room, number>;
  const loud = ROOMS.reduce((a, b) => (dbs[a] >= dbs[b] ? a : b));
  return (
    <div className="relative mx-auto w-full" style={{ aspectRatio: '1600 / 1000' }}>
      <div className="unit-glow absolute inset-[8%] rounded-full" style={{ background: `radial-gradient(closest-side, ${dbColor(dbs[loud])}33, transparent)` }} />
      <img src={UNIT_SRC} alt={`${unit}호 집 단면`} className="relative h-full w-full select-none drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" style={{ opacity: ready ? 1 : 0 }} draggable={false} />
      {!ready && (
        <video src={UNIT_ENTER} autoPlay muted playsInline onEnded={() => setReady(true)} onError={() => setReady(true)}
          className="absolute inset-0 h-full w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" />
      )}
      <motion.div className="absolute inset-0" initial={false} animate={{ opacity: ready ? 1 : 0, scale: ready ? 1 : 0.92 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }} style={{ pointerEvents: ready ? 'auto' : 'none' }}>
      {ROOMS.map((r) => {
        const c = dbColor(dbs[r]), on = r === room;
        return (
          <button key={r} onClick={() => onRoom(r)} className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${A[r][0] * 100}%`, top: `${A[r][1] * 100}%` }}>
            {dbs[r] > 45 && <span className="ping-ring absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" style={{ borderColor: c }} />}
            <span className="relative flex items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 py-1.5 font-bold backdrop-blur-md"
              style={{ borderColor: c, background: on ? c : 'rgb(14 15 17 / 0.82)', color: on ? '#0E0F11' : '#fff', fontSize: big ? 26 : 20 }}>
              {ROOM_LABEL[r]} <span className="num">{dbs[r]}dB</span>
            </span>
          </button>
        );
      })}
      {chip && (
        <span className="absolute rounded-full border-2 border-peach bg-[#2C2B29]/90 px-4 py-1 font-bold text-peach" style={{ left: `${A[loud][0] * 100 + 6}%`, top: `${A[loud][1] * 100 - 14}%`, fontSize: big ? 24 : 18 }}>{chip}</span>
      )}
      </motion.div>
    </div>
  );
}
