import { AnimatePresence, motion } from 'framer-motion';
import { Moon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import facade from '../data/facade.json';
import { FLOOR_DB, THRESHOLD } from '../store/mock';
import { dbColor } from '../lib/db';
import { parseUnit } from '../lib/unitData';

const ASPECT = 1400 / 2200;
const P = facade as unknown as Record<string, [number, number]>;
export const FACADE_SRC = `${import.meta.env.BASE_URL}renders/facade_night.webp`;

/**
 * 블렌더로 렌더한 아파트 정면. 호수를 누르면 카메라가 그 창으로 줌인해요.
 * selected 가 정해지면 확대가 진행되고, 끝나면 onOpen(unit)이 불려요.
 */
export function FacadeStage({ hourIdx, selected, onOpen, onSelect, mine, interactive = () => true, zoom = 7, fit, labels = true, instant = false, bubbles }: {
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
}) {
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
          style={fit ? { borderRadius: 36, boxShadow: '0 40px 120px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.12)' } : undefined} />
        {/* 호수 버튼 */}
        {units.map((u) => {
          const { floor } = parseUnit(u);
          const db = FLOOR_DB[floor]?.[hourIdx] ?? 31;
          const ok = interactive(u), isMine = u === mine, c = dbColor(db);
          return (
            <button key={u} data-sfx="zoom" disabled={!!selected} aria-label={`${u}호`}
              onClick={() => (ok ? onSelect(u) : undefined)}
              onMouseEnter={() => setHover(u)} onMouseLeave={() => setHover(null)}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[4px] transition-all duration-200"
              style={{
                left: `${P[u][0] * 100}%`, top: `${P[u][1] * 100}%`, width: '11.2%', height: '5.3%',
                background: db > THRESHOLD ? `${c}${db > 45 ? '55' : '2e'}` : 'transparent',
                boxShadow: isMine ? '0 0 0 3px #C9B8F5, 0 0 28px #C9B8F5' : hover === u && ok ? `0 0 0 3px #fff, 0 0 30px ${c}` : 'none',
                cursor: ok ? 'pointer' : 'default',
              }}>
              {(hover === u || isMine) && !selected && (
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
          {bubbles && !selected && bubbles.units.filter((u) => P[u]).map((u, i) => (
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
        <motion.div animate={{ opacity: selected || !labels ? 0 : 1 }} className="pointer-events-none">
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
      </motion.div>
      {/* 창을 통과하는 순간의 빛 — 큰 이미지에 필터를 거는 대신 위에 빛 막을 겹쳐서 가볍게 */}
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(55% 45% at 50% 36%, #fff6e8, #ffd9a8 45%, #c99b6a 80%)' }}
        initial={false} animate={{ opacity: sel ? [0, 0, 1] : 0 }} transition={sel ? { duration: 1.8, times: [0, 0.65, 1], ease: 'easeIn' } : { duration: 0.3 }} />
    </div>
  );
}
