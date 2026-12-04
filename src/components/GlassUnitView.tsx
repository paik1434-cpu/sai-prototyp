import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, MessageCircleQuestion, Volume2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { DbGauge } from './DbGauge';
import { UnitStage, UNIT_SRC } from './UnitStage';
import { SaiPostResult } from './SaiPostCard';
import { FLOOR_HOURS, ROOM_LABEL, THRESHOLD, type Room } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor, dbWord } from '../lib/db';
import { ROOMS, parseUnit, unitHours, unitRooms } from '../lib/unitData';

const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;
const tile = (i: number) => ({ initial: { opacity: 0, y: 36, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { ...spring, delay: 0.25 + i * 0.07 } });
const BAR = 150;
/** 영화 장면(창문을 지나 집 안으로)에서 영상이 놓이는 자리 */
const CINEMA = { left: 30, top: 400, width: 1020, height: 637.5 };

/**
 * 키오스크(세로 1080×1620, 공용 · 서서 보는 화면) 전용 집 화면.
 * 인터폰(가로 · 개인)과 달리 레일 없이 위→아래 한 줄 흐름: 머리글 → 방 알약 → 조감도 → 게이지·시간대 → 사이포스트 → 독
 */
export function GlassUnitView({ unit, hourIdx, setHourIdx, onBack }: { unit: string; hourIdx: number; setHourIdx: (i: number) => void; onBack: () => void }) {
  const data = unitRooms(unit);
  const rooms = Object.fromEntries(ROOMS.map((r) => [r, data[r][hourIdx]])) as Record<Room, number>;
  const loud = ROOMS.reduce((a, b) => (rooms[a] >= rooms[b] ? a : b));
  const [room, setRoom] = useState<Room>(loud);
  const hours = unitHours(unit);
  const { floor, line } = parseUnit(unit);
  const posts = useSai((s) => s.saiPosts);
  const answer = useSai((s) => s.answerPost);
  const post = posts.find((p) => p.where.includes(`${line}호 라인`)) ?? posts[0];
  const done = post?.answeredBy.includes('702');
  const col = dbColor(rooms[room]);
  // 1) cinema: 창문 빛 → 블렌더 진입 영상을 화면 가득  2) ui: 영상이 지도 타일 자리로 미끄러지고 유리 패널이 차례로 등장
  const [phase, setPhase] = useState<'cinema' | 'ui'>('cinema');
  const [rect, setRect] = useState(CINEMA);
  const rootRef = useRef<HTMLDivElement>(null), slotRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (phase !== 'ui') return;
    const root = rootRef.current; let el: HTMLElement | null = slotRef.current;
    if (!root || !el) return;
    const w = el.offsetWidth, h = el.offsetHeight; let x = 0, y = 0;
    while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent as HTMLElement | null; }
    const sw = Math.min(w, h * 1.6), sh = sw / 1.6;
    setRect({ left: x + (w - sw) / 2, top: y + (h - sh) / 2, width: sw, height: sh });
  }, [phase]);

  return (
    <motion.div ref={rootRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 z-10 overflow-hidden">
      {/* 흐린 배경: 집 렌더를 크게 깔아 유리 뒤에 색이 비치게 */}
      <div className="absolute inset-0 bg-[#080a12]" />
      <motion.img src={UNIT_SRC} alt="" aria-hidden initial={{ scale: 2.4, rotate: -6 }} animate={{ scale: 2.9, rotate: 0 }} transition={{ duration: 1.4, ease: 'easeOut' }}
        className="absolute left-1/2 top-[18%] w-[1200px] -translate-x-1/2 opacity-70 blur-[46px] saturate-150" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#080a12]/50 via-transparent to-[#080a12]/85" />

      {/* 집 렌더(영상 → 정지 이미지) — 한 요소가 영화 자리에서 지도 타일 자리로 이어서 움직여요 */}
      <motion.div className="absolute z-20" initial={{ ...CINEMA, opacity: 0, scale: 1.5, filter: 'blur(16px)' }}
        animate={{ ...rect, opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={phase === 'cinema' ? { duration: 1.1, ease: [0.22, 1, 0.36, 1] } : { type: 'spring', stiffness: 90, damping: 18, mass: 1.1 }}
        onClick={() => phase === 'cinema' && setPhase('ui')}>
        <UnitStage unit={unit} hourIdx={hourIdx} room={room} onRoom={setRoom} big intro onIntroEnd={() => setPhase('ui')} />
      </motion.div>

      {/* 영화 장면 자막 */}
      <AnimatePresence>
        {phase === 'cinema' && (
          <motion.div key="cap" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.5 } }} exit={{ opacity: 0, y: -20 }}
            className="pointer-events-none absolute inset-x-0 top-[230px] z-20 text-center">
            <p className="text-[26px] font-bold text-white/60">7동 · {floor}F · {line}호 라인</p>
            <p className="text-[64px] font-bold leading-tight">{unit}호로 들어가요</p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* 창문을 지나는 순간의 따뜻한 빛 */}
      <motion.div className="pointer-events-none absolute inset-0 z-30" style={{ background: 'radial-gradient(60% 45% at 50% 36%, #fff6e8, #ffcf96 40%, #6b4a2c 75%, #1a1410)' }}
        initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.0, ease: [0.4, 0, 0.2, 1] }} />

      {phase === 'ui' && (<>

      {/* 머리글 */}
      <motion.header {...tile(-4)} className="absolute left-10 right-10 top-10 z-10 flex items-center gap-5">
        <button data-sfx="back" onClick={onBack} aria-label="우리 동으로" className="glass flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full border border-white/20"><ArrowLeft size={36} /></button>
        <div className="min-w-0 flex-1">
          <p className="text-[22px] font-bold text-white/60">7동 · {floor}F · {line}호 라인</p>
          <p className="text-[42px] font-bold leading-tight">{unit}호 소리 지도</p>
        </div>
        <div className="glass rounded-full border border-white/20 px-6 py-3">
          <p className="num text-[34px] font-bold leading-none">21:42</p>
        </div>
      </motion.header>

      {/* 방 알약 내비 */}
      <motion.nav {...tile(-3)} role="tablist" aria-label="방" className="glass absolute left-1/2 top-[160px] z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/20 p-2">
        {ROOMS.map((r) => (
          <motion.button key={r} role="tab" aria-selected={room === r} whileTap={{ scale: 0.94 }} onClick={() => setRoom(r)}
            className={`relative flex items-center gap-2.5 rounded-full px-8 py-4 text-[28px] font-bold ${room === r ? 'text-[#0E0F11]' : 'text-white/80'}`}>
            {room === r && <motion.span layoutId="k-room" transition={spring} className="absolute inset-0 rounded-full bg-white" />}
            <span className="relative">{ROOM_LABEL[r]}</span>
            <span className="num relative text-[24px]" style={{ color: dbColor(rooms[r]) }}>{rooms[r]}</span>
          </motion.button>
        ))}
      </motion.nav>

      {/* 큰 유리 패널 */}
      <motion.section initial={{ opacity: 0, y: 60, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: 0.1 }}
        className="glass absolute bottom-[175px] left-10 right-10 top-[268px] overflow-hidden rounded-[56px] border border-white/25 p-6 [backdrop-filter:blur(40px)_saturate(180%)]">
        <div className="grid h-full grid-cols-[360px_1fr] grid-rows-[1.35fr_1fr_auto] gap-5">
          {/* 조감도 */}
          <motion.div {...tile(0)} className="spot relative col-span-2 flex flex-col overflow-hidden rounded-[40px] border border-white/15 bg-black/25">
            <div className="relative z-10 flex items-baseline justify-between px-8 pt-6">
              <p className="text-[24px] font-bold text-white/70">{ROOM_LABEL[room]} · {FLOOR_HOURS[hourIdx]}시</p>
              <p className="text-[36px] font-bold"><span className="num" style={{ color: col }}>{rooms[room]}dB</span> <span className="text-[24px] text-white/60">{dbWord(rooms[room])}</span></p>
            </div>
            <div className="relative min-h-0 flex-1">
              <div ref={slotRef} className="absolute inset-x-6 bottom-3 top-0" />
            </div>
          </motion.div>
          {/* 게이지 */}
          <motion.div {...tile(1)} className="spot relative flex flex-col items-center justify-center overflow-hidden rounded-[40px] border border-white/15 bg-white/[0.07]">
            <span className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(70% 60% at 50% 100%, ${col}55, transparent)` }} />
            <div className="relative"><DbGauge db={rooms[room]} size={300} label={`${unit}호 ${ROOM_LABEL[room]}`} /></div>
          </motion.div>
          {/* 시간대별 막대 = 시간 선택 */}
          <motion.div {...tile(2)} className="spot flex flex-col rounded-[40px] border border-white/15 bg-white/[0.07] p-6">
            <p className="flex items-center gap-2 text-[24px] font-bold text-white/70"><Volume2 size={26} /> 시간대별 최고 데시벨</p>
            <p className="text-[19px] text-white/50">막대를 누르면 그 시간으로 바뀌어요 · 점선은 기준 {THRESHOLD}dB</p>
            <div className="relative mt-auto flex items-end gap-3" style={{ height: BAR + 36 }} role="radiogroup" aria-label="시간대">
              <span className="absolute left-0 right-0 border-t-2 border-dashed border-white/30" style={{ bottom: ((THRESHOLD - 28) / 35) * BAR }} />
              {hours.map((v, i) => (
                <button key={i} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)} className="relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="num text-[24px] font-bold" style={{ color: dbColor(v) }}>{v}</span>
                  <motion.span initial={{ height: 0 }} animate={{ height: Math.max(10, ((v - 28) / 35) * BAR) }} transition={{ ...spring, delay: 0.5 + i * 0.06 }}
                    className="w-full rounded-[14px]" style={{ background: `linear-gradient(180deg, ${dbColor(v)}, ${dbColor(v)}88)`, opacity: i === hourIdx ? 1 : 0.45, boxShadow: i === hourIdx ? `0 0 30px ${dbColor(v)}88` : undefined }} />
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-3">{FLOOR_HOURS.map((h, i) => <span key={h} className={`num flex-1 text-center text-[21px] ${i === hourIdx ? 'font-bold text-white' : 'text-white/55'}`}>{h}시</span>)}</div>
          </motion.div>
          {/* 사이포스트 */}
          {post && (
            <motion.div {...tile(3)} className="shine col-span-2 rounded-[40px] p-7 text-[#0E0F11]" style={{ background: 'linear-gradient(135deg, #f7a8e0 0%, #b99cf7 50%, #7aa7f7 100%)' }}>
              <p className="flex items-center gap-2 text-[22px] font-bold"><MessageCircleQuestion size={26} /> 사이포스트 · {post.where}</p>
              <p className="mt-1 text-[32px] font-bold leading-tight"><span className="num">{post.at}</span>쯤 {post.sound}, 같은 시간에 들으셨나요?</p>
              {done ? <div className="mt-3 rounded-[22px] bg-black/45 p-4 text-white"><SaiPostResult post={post} size={21} /></div> : (
                <div className="mt-4 flex gap-3">
                  {([['heard', '저도 들었어요'], ['me', '이때는 저예요'], ['unsure', '잘 모르겠어요']] as const).map(([k, l], i) => (
                    <button key={k} data-sfx="send" onClick={() => answer(post.id, '702', k)} className={`flex-1 rounded-full py-4 text-[25px] font-bold ${i === 0 ? 'bg-[#0E0F11] text-white' : 'bg-white/55'}`}>{l}</button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </motion.section>
      </>)}
    </motion.div>
  );
}
