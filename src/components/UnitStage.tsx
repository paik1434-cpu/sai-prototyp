import unitAnchors from '../data/unit.json';
import { ROOM_LABEL, type Room } from '../store/mock';
import { dbColor } from '../lib/db';
import { ROOMS, unitRooms } from '../lib/unitData';

const A = unitAnchors as Record<Room, [number, number]>;
export const UNIT_SRC = `${import.meta.env.BASE_URL}renders/unit.png`;

/** 블렌더 렌더(아이소메트릭 단면)에 구역별 dB 핀을 얹은 집 보기 */
export function UnitStage({ unit, hourIdx, room, onRoom, chip, big = false }: {
  unit: string; hourIdx: number; room: Room; onRoom: (r: Room) => void; chip?: string; big?: boolean;
}) {
  const data = unitRooms(unit);
  const dbs = Object.fromEntries(ROOMS.map((r) => [r, data[r][hourIdx]])) as Record<Room, number>;
  const loud = ROOMS.reduce((a, b) => (dbs[a] >= dbs[b] ? a : b));
  return (
    <div className="relative mx-auto w-full" style={{ aspectRatio: '1600 / 1000' }}>
      <div className="unit-glow absolute inset-[8%] rounded-full" style={{ background: `radial-gradient(closest-side, ${dbColor(dbs[loud])}33, transparent)` }} />
      <img src={UNIT_SRC} alt={`${unit}호 집 단면`} className="relative h-full w-full select-none drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" draggable={false} />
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
    </div>
  );
}
