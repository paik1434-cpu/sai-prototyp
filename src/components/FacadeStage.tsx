import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Hand, Moon, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import facade from '../data/facade.json';
import { FLOOR_DB, THRESHOLD } from '../store/mock';
import { dbColor, dbWord } from '../lib/db';
import slab from '../data/floor_slab.json';
import { parseUnit } from '../lib/unitData';

const ASPECT = 1400 / 2200;
const P = facade as unknown as Record<string, [number, number]>;
export const FACADE_SRC = `${import.meta.env.BASE_URL}renders/facade_night.webp`;
/** 블렌더로 렌더한 ‘한 층’ 모형 (집 4채를 나란히 · 위에서 비스듬히) */
/** 하늘에서 건물 정면까지 날아 들어오는 블렌더 영상 (마지막 장면 = FACADE_SRC 구도) */
export const FLY_SRC = `${import.meta.env.BASE_URL}renders/fly_in.mp4`;
export const SLAB_SRC = `${import.meta.env.BASE_URL}renders/floor_slab.webp`;
const SLAB_ASPECT = 2400 / 900;
const QUAD = (slab as { quad: Record<string, number[][]> }).quad;
const CENTER = (slab as { center: Record<string, number[]> }).center;
/** 렌더 안에서 모형이 차지하는 세로 범위(위·아래 빈 곳은 잘라 써요) */
const SLAB_CROP = [0.2, 0.78] as const;

/**
 * 블렌더로 렌더한 아파트 정면. 호수를 누르면 카메라가 그 창으로 줌인해요.
 * selected 가 정해지면 확대가 진행되고, 끝나면 onOpen(unit)이 불려요.
 */
export function FacadeStage({ hourIdx, selected, onOpen, onSelect, mine, interactive = () => true, zoom = 7, fit, labels = true, instant = false, bubbles, floors: floorMode = false, intro = false }: {
  hourIdx: number; selected: string | null; onSelect: (u: string | null) => void; onOpen: (u: string) => void;
  mine?: string; interactive?: (u: string) => boolean; zoom?: number;
  /** 줌인 없이 바로 열기(키오스크: 누르면 곧장 블렌더 영상). onOpen 은 부르지 않아요 — 부모가 직접 열어요 */
  instant?: boolean;
  /** 건물(지붕~로비)이 들어갈 화면 세로 범위(0~1). 주면 건물 전체가 보이게 맞추고 양옆은 흐린 렌더로 채워요 */
  fit?: [number, number];
  /** 층별 dB 배지 표시 */
  labels?: boolean;
  /** 배려시간 말풍선 (홍보 영상 10 장면): 이 호수들 창문 위에 🌙 시간 말풍선이 하나씩 떠요 */
  bubbles?: { units: string[]; label: string };
  /** 층 열기 연출(키오스크): 창을 누르면 그 층 위가 들려 올라가고 한 층 모형이 펼쳐져요. 모형에서 집을 누르면 onSelect */
  floors?: boolean;
  /** 처음 들어올 때 하늘에서 날아 들어오는 영상 */
  intro?: boolean;
}) {
  const [flying, setFlying] = useState(intro);
  useEffect(() => {
    if (!flying) { delete document.documentElement.dataset.intro; return; }
    document.documentElement.dataset.intro = '1';
    const safety = setTimeout(() => setFlying(false), 6000); // 영상이 못 뜨면 그냥 넘어가요
    return () => clearTimeout(safety);
  }, [flying]);
  const box = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState({ w: 1000, h: 1500 });
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const f = () => setDim({ w: el.offsetWidth, h: el.offsetHeight });
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  // 이미지 안에서 지붕 ~ 로비 바닥이 차지하는 세로 범위
  const R0 = 0.135, R1 = 0.885;
  const ih = fit ? (dim.h * (fit[1] - fit[0])) / (R1 - R0) : dim.w / ASPECT;
  const iw = fit ? ih * ASPECT : dim.w;
  const left = (dim.w - iw) / 2;
  const top = fit ? dim.h * fit[0] - R0 * ih : dim.h * 0.472 - 0.493 * ih; // 건물 중심을 화면 가운데보다 약간 위에
  const sel = selected && !instant ? P[selected] : null;
  const ox = sel ? left + sel[0] * iw : dim.w / 2, oy = sel ? top + sel[1] * ih : dim.h / 2;
  const [hover, setHover] = useState<string | null>(null);
  const [openFloor, setOpenFloor] = useState<number | null>(null);
  const [slabHover, setSlabHover] = useState<string | null>(null);
  useEffect(() => { if (selected) setOpenFloor(null); }, [selected]);
  const hoverFloor = floorMode && hover ? parseUnit(hover).floor : null;
  // 층 띠: 한 층의 세로 범위(이미지 비율 0~1)
  const step = Math.abs(P['301'][1] - P['201'][1]);
  const band = (fl: number) => ({ top: P[`${fl}01`][1] - step * 0.5, bot: P[`${fl}01`][1] + step * 0.5, l: P[`${fl}01`][0] - 0.075, r: P[`${fl}04`][0] + 0.075 });
  const ob = openFloor ? band(openFloor) : null;
  // 펼친 층 모형 크기 → 위·아래가 벌어질 거리
  const slabW = Math.min(iw * 1.16, dim.w * 0.96), slabH = slabW / SLAB_ASPECT;
  const gap = slabH * (SLAB_CROP[1] - SLAB_CROP[0]) + 250;
  const lift = Math.max(0, (gap - step * ih) / 2);
  const ease = [0.22, 1, 0.36, 1] as const;
  const units = Object.keys(P);
  const floors = Array.from({ length: 11 }, (_, i) => i + 2);
  // 줌인(1.8초)이 끝나는 순간 집 화면을 열어요
  const openRef = useRef(onOpen); openRef.current = onOpen;
  useEffect(() => {
    if (!selected || instant) return;
    const id = setTimeout(() => openRef.current(selected), 1700);
    return () => clearTimeout(id);
  }, [selected, instant]);

  return (
    <div ref={box} data-dim={`${dim.w}x${dim.h}`} className="absolute inset-0 overflow-hidden bg-[#0a0b12]" style={{ perspective: 1400 }}>
      {fit && (
        <motion.img src={FACADE_SRC} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-80 blur-[28px] saturate-150 will-change-transform"
          animate={sel ? { scale: 1.6, opacity: 0.4 } : undefined}
          transition={{ duration: 1.05 }} />
      )}
      {fit && <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_45%,transparent,#080a12cc)]" />}
      <motion.div
        className="absolute will-change-transform" style={{ left, top, width: iw, height: ih, transformOrigin: `${ox - left}px ${oy - top}px`, transformPerspective: 1400 }}
        // 카메라가 사선으로 돌아 들어가다가 마지막에 그 창을 정면으로 마주 보며 통과해요
        animate={sel
          ? { scale: zoom, x: dim.w / 2 - ox, y: dim.h * 0.36 - oy,
              rotateY: [0, (sel[0] < 0.5 ? 1 : -1) * 30, (sel[0] < 0.5 ? 1 : -1) * 12, 0], rotateX: [0, 16, 8, 0], rotateZ: [0, sel[0] < 0.5 ? -2 : 2, 0, 0] }
          : { scale: 1, x: 0, y: 0, rotateY: 0, rotateX: 0, rotateZ: 0 }}
        transition={{ duration: 1.8, ease: [0.4, 0, 0.25, 1],
          rotateY: { duration: 1.8, times: [0, 0.4, 0.8, 1], ease: 'easeInOut' }, rotateX: { duration: 1.8, times: [0, 0.4, 0.8, 1], ease: 'easeInOut' }, rotateZ: { duration: 1.8, times: [0, 0.4, 0.8, 1] } }}
      >
        <motion.img src={FACADE_SRC} alt="7동 아파트 정면" className="h-full w-full select-none" draggable={false}
          animate={{ opacity: ob ? 0 : 1 }} transition={{ duration: 0.01, delay: ob ? 0 : 0.85 }}
          style={fit ? { borderRadius: 36, boxShadow: '0 40px 120px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.12)' } : undefined} />
        {/* 층 열기: 같은 렌더를 위·아래로 잘라서 위층은 들어 올리고 아래층은 살짝 내려요 (이미지 두 장 · transform 만) */}
        {floorMode && (
          <>
            <motion.img src={FACADE_SRC} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none"
              style={{ clipPath: `inset(0 0 ${(1 - (ob?.top ?? 0.5)) * 100}% 0 round 36px 36px 0 0)`, opacity: ob ? 1 : 0 }}
              animate={{ y: ob ? -lift : 0, opacity: ob ? 0.55 : 0 }} transition={{ duration: 0.85, ease, opacity: { duration: ob ? 0.01 : 0.2, delay: ob ? 0 : 0.7 } }} />
            <motion.img src={FACADE_SRC} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none"
              style={{ clipPath: `inset(${(ob?.bot ?? 0.5) * 100}% 0 0 0 round 0 0 36px 36px)`, opacity: ob ? 1 : 0 }}
              animate={{ y: ob ? lift : 0, opacity: ob ? 0.4 : 0 }} transition={{ duration: 0.85, ease, opacity: { duration: ob ? 0.01 : 0.2, delay: ob ? 0 : 0.7 } }} />
          </>
        )}
        {/* 첫 진입: 하늘에서 날아 들어와 이 사진과 똑같은 구도에서 멈춰요 → 서서히 사라지며 사진으로 이어져요 */}
        <AnimatePresence>
          {flying && (
            <motion.div key="fly" className="absolute inset-0 z-30 cursor-pointer overflow-hidden" style={{ borderRadius: fit ? 36 : 0 }}
              initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }} onClick={() => setFlying(false)}>
              <video src={FLY_SRC} autoPlay muted playsInline preload="auto" onEnded={() => setFlying(false)} onError={() => setFlying(false)}
                className="h-full w-full object-cover" aria-label="하늘에서 7동으로 날아 들어가는 장면" />
            </motion.div>
          )}
        </AnimatePresence>
        {/* 층에 손을 올리면 그 층 전체가 빛나요 */}
        <AnimatePresence>
          {hoverFloor && !ob && !selected && (() => { const b = band(hoverFloor); const db = FLOOR_DB[hoverFloor]?.[hourIdx] ?? 31; return (
            <motion.div key={hoverFloor} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="pointer-events-none absolute rounded-[6px] border-2 border-white/90 bg-white/10"
              style={{ left: `${b.l * 100}%`, width: `${(b.r - b.l) * 100}%`, top: `${b.top * 100}%`, height: `${(b.bot - b.top) * 100}%` }}>
              <span className="num absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-[20px] font-bold text-[#0E0F11]">
                {hoverFloor}층 <span style={{ color: db > THRESHOLD ? '#E0701F' : '#3E8F70' }}>{db}dB</span>
              </span>
            </motion.div>
          ); })()}
        </AnimatePresence>
        {/* 호수 버튼 */}
        {units.map((u) => {
          const { floor } = parseUnit(u);
          const db = FLOOR_DB[floor]?.[hourIdx] ?? 31;
          const ok = interactive(u), isMine = u === mine, c = dbColor(db);
          return (
            <button key={u} data-sfx="zoom" disabled={!!selected} aria-label={`${u}호`}
              onClick={() => (!ok ? undefined : floorMode ? setOpenFloor(floor) : onSelect(u))}
              onMouseEnter={() => setHover(u)} onMouseLeave={() => setHover(null)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[4px] transition-all duration-200 ${ob ? 'pointer-events-none opacity-0' : ''}`}
              style={{
                left: `${P[u][0] * 100}%`, top: `${P[u][1] * 100}%`, width: '11.2%', height: '5.3%',
                background: db > THRESHOLD ? `${c}${db > 45 ? '55' : '2e'}` : 'transparent',
                boxShadow: isMine ? '0 0 0 3px #C9B8F5, 0 0 28px #C9B8F5' : hover === u && ok ? `0 0 0 3px #fff, 0 0 30px ${c}` : 'none',
                cursor: ok ? 'pointer' : 'default',
              }}>
              {(hover === u || isMine) && !selected && !floorMode && (
                <span className="absolute -top-[34px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0E0F11]/90 px-3 py-0.5 text-[18px] font-bold" style={{ color: isMine ? '#C9B8F5' : '#fff' }}>
                  {isMine ? `우리 집 ${u}호` : `${u}호`}
                </span>
              )}
              {/* 누른 창에서 퍼지는 물결 (눌렀다는 확실한 손맛) */}
              {selected === u && [0, 0.18].map((d) => (
                <motion.span key={d} className="pointer-events-none absolute inset-0 rounded-[6px] border-2 border-white"
                  initial={{ opacity: 0.9, scale: 1 }} animate={{ opacity: 0, scale: 2.2 }} transition={{ duration: 0.7, delay: d, ease: 'easeOut' }} />
              ))}
              {selected === u && <motion.span className="pointer-events-none absolute inset-0 rounded-[4px] bg-white" initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />}
            </button>
          );
        })}
        {/* 배려시간 말풍선: 층마다 하나씩만 (겹치지 않게) */}
        <AnimatePresence>
          {bubbles && !selected && !ob && bubbles.units.filter((u) => P[u]).map((u, i) => (
            <motion.span key={u} className="pointer-events-none absolute z-10 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[17px] font-bold text-[#0E0F11] shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              style={{ left: `${P[u][0] * 100}%`, top: `calc(${P[u][1] * 100}% - 2.6% - 22px)`, transformOrigin: '50% 100%' }}
              initial={{ opacity: 0, scale: 0.3, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18, delay: 0.3 + i * 0.12 }}>
              <Moon size={16} className="text-[#7B61D9]" fill="currentColor" />{bubbles.label}
              <span className="absolute -bottom-[6px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-white" />
            </motion.span>
          ))}
        </AnimatePresence>
        {/* 층별 dB */}
        <motion.div animate={{ opacity: selected || !labels || ob ? 0 : 1 }} className="pointer-events-none">
          {floors.map((f) => {
            const db = FLOOR_DB[f][hourIdx];
            return (
              <span key={f} className="num absolute -translate-y-1/2 rounded-full border-2 bg-[#0E0F11]/85 px-3 py-0.5 text-[20px] font-bold text-white"
                style={{ left: '79.5%', top: `${P[`${f}01`][1] * 100}%`, borderColor: dbColor(db) }}>
                {f}F <span style={{ color: dbColor(db) }}>{db}</span>
              </span>
            );
          })}
        </motion.div>
        {/* 벌어진 틈 뒤 어두운 막 (뒤쪽 건물이 비쳐 보이지 않게) */}
        <AnimatePresence>
          {ob && (
            <motion.div key="gapbg" className="pointer-events-none absolute z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease }}
              style={{ left: -iw, width: iw * 3, top: ((ob.top + ob.bot) / 2) * ih - gap / 2, height: gap,
                background: 'linear-gradient(180deg, transparent, #0a0b12f2 14%, #0a0b12f2 86%, transparent)' }} />
          )}
        </AnimatePresence>
        {/* 펼쳐진 한 층: 위층 표시 → 층 제목 → 모형 → 안내 → 아래층 표시 (위·아래로 벌어진 틈 가운데) */}
        <AnimatePresence>
          {ob && openFloor && (() => {
            const db = FLOOR_DB[openFloor]?.[hourIdx] ?? 31, up = FLOOR_DB[openFloor + 1]?.[hourIdx], down = FLOOR_DB[openFloor - 1]?.[hourIdx];
            const mid = ((ob.top + ob.bot) / 2) * ih;
            return (
              <motion.div key={openFloor} className="absolute z-20 flex flex-col items-center" style={{ left: (iw - slabW) / 2, width: slabW, top: mid - gap / 2 + 6, height: gap - 12, transformPerspective: 1600 }}
                initial={{ opacity: 0, scale: 0.86, rotateX: 34, y: 24 }} animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 16 }}
                transition={{ duration: 0.75, ease, delay: 0.25 }}>
                {up !== undefined && <Neighbor dir="up" f={openFloor + 1} db={up} />}
                <div className="mt-3 flex w-full items-end justify-between px-6">
                  <div>
                    <p className="text-[48px] font-bold leading-none">{openFloor}층</p>
                    <p className="num mt-2 text-[22px] font-bold" style={{ color: dbColor(db) }}>평균 {db}dB · {dbWord(db)}</p>
                  </div>
                  <button onClick={() => setOpenFloor(null)} aria-label="건물로 돌아가기" data-sfx="back" className="flex h-[68px] w-[68px] items-center justify-center rounded-full border border-white/25 bg-[#0E0F11]/85"><X size={32} /></button>
                </div>
                <div className="relative mt-2 w-full" style={{ height: slabH * SLAB_CROP[1] - slabH * SLAB_CROP[0] }}>
                  <div className="absolute inset-x-0" style={{ top: -slabH * SLAB_CROP[0], height: slabH }}>
                    <img src={SLAB_SRC} alt={`${openFloor}층 모형`} draggable={false} className="h-full w-full select-none" />
                    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                      {(['01', '02', '03', '04'] as const).map((k) => {
                        const u = `${openFloor}${k}`, on = slabHover === u;
                        return (
                          <polygon key={k} points={QUAD[k].map(([x, y]) => `${x * 1000},${y * 1000}`).join(' ')} data-sfx="zoom" role="button" aria-label={`${u}호로 들어가기`}
                            onMouseEnter={() => setSlabHover(u)} onMouseLeave={() => setSlabHover(null)} onClick={() => interactive(u) && onSelect(u)}
                            className="cursor-pointer transition-[fill,stroke] duration-200" vectorEffect="non-scaling-stroke"
                            fill={on ? 'rgba(201,184,245,0.30)' : 'rgba(255,255,255,0)'} stroke={on ? '#C9B8F5' : 'rgba(255,255,255,0)'} strokeWidth={3} />
                        );
                      })}
                    </svg>
                    {(['01', '02', '03', '04'] as const).map((k, i) => {
                      const u = `${openFloor}${k}`, on = slabHover === u, topY = Math.min(...QUAD[k].map((p) => p[1]));
                      return (
                        <motion.span key={k} className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full px-3.5 py-1 text-[19px] font-bold transition-colors"
                          style={{ left: `${CENTER[k][0] * 100}%`, top: `${topY * 100 - 2}%`, background: on ? '#C9B8F5' : 'rgba(14,15,17,0.85)', color: on ? '#0E0F11' : '#fff' }}
                          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.8 + i * 0.08 }}>
                          {u}호
                        </motion.span>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-3 flex items-center gap-2 text-[21px] font-bold text-white/70"><Hand size={22} /> 집을 누르면 안으로 들어가요</p>
                <span className="flex-1" />
                {down !== undefined && <Neighbor dir="down" f={openFloor - 1} db={down} />}
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </motion.div>
      {/* 창을 통과하는 순간의 빛 — 큰 이미지에 필터를 거는 대신 위에 빛 막을 겹쳐서 가볍게 */}
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(55% 45% at 50% 36%, #fff6e8, #ffd9a8 45%, #c99b6a 80%)' }}
        initial={false} animate={{ opacity: sel ? [0, 0, 1] : 0 }} transition={sel ? { duration: 1.8, times: [0, 0.65, 1], ease: 'easeIn' } : { duration: 0.3 }} />
    </div>
  );
}

/** 펼친 층 위·아래: 그 층과 맞닿은 이웃 층의 소리 */
function Neighbor({ dir, f, db }: { dir: 'up' | 'down'; f: number; db: number }) {
  return (
    <span className="num flex items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-[#0E0F11]/85 px-4 py-1.5 text-[19px] font-bold text-white/80">
      {dir === 'up' ? <ArrowUp size={18} /> : <ArrowDown size={18} />}{dir === 'up' ? '위층' : '아래층'} {f}F <span style={{ color: dbColor(db) }}>{db}dB</span>
    </span>
  );
}
