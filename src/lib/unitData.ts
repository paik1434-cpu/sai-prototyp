import { FLOOR_DB, HOME_DB, type Room } from '../store/mock';

export const parseUnit = (u: string) => ({ floor: parseInt(u.slice(0, -2), 10), line: parseInt(u.slice(-1), 10) });
export const ROOMS: Room[] = ['living', 'kitchen', 'kids', 'master'];

const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };
const OFFSET: Record<Room, number> = { living: 3, kids: 1, kitchen: -1, master: -3 };

/** 호수별 구역 dB (18~23시). 702·802·703은 목업 원본, 나머지는 층 평균에서 파생한 시연값 */
export function unitRooms(unit: string): Record<Room, number[]> {
  if (HOME_DB[unit]) return HOME_DB[unit];
  const { floor } = parseUnit(unit);
  const base = FLOOR_DB[floor] ?? FLOOR_DB[2];
  const out = {} as Record<Room, number[]>;
  for (const r of ROOMS) out[r] = base.map((v, i) => Math.max(27, v + OFFSET[r] + ((hash(unit + r + i) % 5) - 2)));
  return out;
}
export const unitPeak = (unit: string, hourIdx: number) => Math.max(...ROOMS.map((r) => unitRooms(unit)[r][hourIdx]));
export const unitHours = (unit: string) => [0, 1, 2, 3, 4, 5].map((i) => unitPeak(unit, i));
