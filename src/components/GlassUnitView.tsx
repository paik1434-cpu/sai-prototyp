import { motion } from 'framer-motion';
import { ArrowLeft, BarChart3, Bell, Home, MessageCircleQuestion, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { DbGauge } from './DbGauge';
import { UnitStage, UNIT_SRC } from './UnitStage';
import { SaiPostResult } from './SaiPostCard';
import { FLOOR_HOURS, ROOM_LABEL, THRESHOLD, type Room } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor, dbWord } from '../lib/db';
import { ROOMS, parseUnit, unitHours, unitRooms } from '../lib/unitData';

const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;
const tile = (i: number) => ({ initial: { opacity: 0, y: 36, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { ...spring, delay: 0.25 + i * 0.07 } });

/** 레퍼런스(리퀴드 글래스 스마트홈)처럼: 흐린 배경 위에 큰 유리 패널 + 상단 알약 내비 + 왼쪽 레일 + 타일 */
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

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0 z-10 overflow-hidden">
      {/* 흐린 배경: 집 렌더를 크게 깔아 유리 뒤에 색이 비치게 */}
      <div className="absolute inset-0 bg-[#080a12]" />
      <motion.img src={UNIT_SRC} alt="" aria-hidden initial={{ scale: 2.4, rotate: -6 }} animate={{ scale: 2.9, rotate: 0 }} transition={{ duration: 1.4, ease: 'easeOut' }}
        className="absolute left-1/2 top-[18%] w-[1200px] -translate-x-1/2 opacity-70 blur-[46px] saturate-150" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#080a12]/50 via-transparent to-[#080a12]/85" />

      {/* 상단 알약 내비 */}
      <motion.nav {...tile(-3)} className="glass absolute left-1/2 top-[130px] z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 p-2.5">
        {ROOMS.map((r) => (
          <button key={r} onClick={() => setRoom(r)} className={`flex items-center gap-2 rounded-full px-7 py-3.5 text-[26px] font-bold ${room === r ? 'bg-white text-[#0E0F11]' : 'text-white/80'}`}>
            {ROOM_LABEL[r]} <span className="num text-[22px]" style={{ color: room === r ? dbColor(rooms[r]) : undefined }}>{rooms[r]}</span>
          </button>
        ))}
      </motion.nav>
      <motion.button {...tile(-3)} onClick={onBack} aria-label="우리 동으로" className="glass absolute left-10 top-[132px] z-10 flex h-[78px] w-[78px] items-center justify-center rounded-full border border-white/20"><ArrowLeft size={34} /></motion.button>

      {/* 왼쪽 아이콘 레일 */}
      <motion.aside {...tile(-2)} className="glass absolute left-10 top-[500px] z-10 flex flex-col gap-3 rounded-full border border-white/20 p-3">
        {[Home, BarChart3, MessageCircleQuestion, Bell].map((I, i) => (
          <span key={i} className={`flex h-[70px] w-[70px] items-center justify-center rounded-full ${i === 0 ? 'bg-white text-[#0E0F11]' : 'text-white/80'}`}><I size={32} /></span>
        ))}
      </motion.aside>

      {/* 큰 유리 패널 */}
      <motion.section initial={{ opacity: 0, y: 60, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: 0.1 }}
        className="glass absolute bottom-[290px] left-[140px] right-10 top-[262px] overflow-hidden rounded-[56px] border border-white/25 p-6 [backdrop-filter:blur(40px)_saturate(180%)]">
        <div className="grid h-full grid-cols-[340px_1fr] grid-rows-[1.05fr_1fr] gap-5">
          {/* 조감도 */}
          <motion.div {...tile(0)} className="relative col-span-2 overflow-hidden rounded-[40px] border border-white/15 bg-black/25">
            <div className="absolute left-7 top-5 z-10">
              <p className="text-[22px] font-bold text-white/70">{floor}F · {line}호 라인</p>
              <p className="text-[34px] font-bold">{unit}호 우리 집 소리 지도</p>
            </div>
            <motion.div initial={{ scale: 1.25, y: -30, rotateX: 18 }} animate={{ scale: 1, y: 0, rotateX: 0 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-6 bottom-0 top-8 flex items-center" style={{ perspective: 1200 }}>
              <UnitStage unit={unit} hourIdx={hourIdx} room={room} onRoom={setRoom} big />
            </motion.div>
          </motion.div>
          {/* 게이지 */}
          <motion.div {...tile(1)} className="relative flex flex-col items-center justify-center overflow-hidden rounded-[40px] border border-white/15 bg-white/[0.07]">
            <span className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(70% 60% at 50% 100%, ${col}55, transparent)` }} />
            <DbGauge db={rooms[room]} size={300} label={`${unit}호 ${ROOM_LABEL[room]}`} />
            <p className="relative -mt-3 text-[28px] font-bold">{ROOM_LABEL[room]} · {dbWord(rooms[room])}</p>
            <p className="num relative text-[22px] text-white/60">{FLOOR_HOURS[hourIdx]}시 · 기준 {THRESHOLD}dB</p>
          </motion.div>
          {/* 시간대 + 사이포스트 */}
          <div className="grid grid-rows-[1fr_auto] gap-5">
            <motion.div {...tile(2)} className="rounded-[40px] border border-white/15 bg-white/[0.07] p-6">
              <p className="flex items-center gap-2 text-[24px] font-bold text-white/70"><Volume2 size={26} /> 시간대별 데시벨</p>
              <div className="relative mt-2 flex h-[170px] items-end gap-3">
                <span className="absolute left-0 right-0 border-t-2 border-dashed border-white/30" style={{ bottom: `${((THRESHOLD - 25) / 40) * 100}%` }} />
                {hours.map((v, i) => (
                  <button key={i} onClick={() => setHourIdx(i)} className="relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="num text-[22px] font-bold" style={{ color: dbColor(v) }}>{v}</span>
                    <motion.span initial={{ height: 0 }} animate={{ height: `${((v - 25) / 40) * 100}%` }} transition={{ ...spring, delay: 0.5 + i * 0.06 }}
                      className="w-full rounded-[12px]" style={{ background: `linear-gradient(180deg, ${dbColor(v)}, ${dbColor(v)}88)`, opacity: i === hourIdx ? 1 : 0.5 }} />
                  </button>
                ))}
              </div>
              <div className="mt-1 flex gap-3">{FLOOR_HOURS.map((h) => <span key={h} className="num flex-1 text-center text-[20px] text-white/55">{h}시</span>)}</div>
            </motion.div>
            {post && (
              <motion.div {...tile(3)} className="rounded-[40px] p-6 text-[#0E0F11]" style={{ background: 'linear-gradient(135deg, #f7a8e0 0%, #b99cf7 50%, #7aa7f7 100%)' }}>
                <p className="flex items-center gap-2 text-[22px] font-bold"><MessageCircleQuestion size={26} /> 사이포스트 · {post.where}</p>
                <p className="mt-1 text-[30px] font-bold leading-tight">{post.at}쯤 {post.sound}, 같은 시간에 들으셨나요?</p>
                {done ? <div className="mt-3 rounded-[20px] bg-black/45 p-3 text-white"><SaiPostResult post={post} size={21} /></div> : (
                  <div className="mt-3 flex gap-3">
                    {([['heard', '저도 들었어요'], ['me', '이때는 저예요'], ['unsure', '잘 모르겠어요']] as const).map(([k, l], i) => (
                      <button key={k} onClick={() => answer(post.id, '702', k)} className={`flex-1 rounded-full py-3 text-[23px] font-bold ${i === 0 ? 'bg-[#0E0F11] text-white' : 'bg-white/55'}`}>{l}</button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </motion.section>
      {/* 시간 선택 */}
      <motion.div {...tile(4)} className="absolute inset-x-0 bottom-[205px] z-10 flex justify-center">
        <div className="glass flex gap-2 rounded-full border border-white/20 p-2">
          {FLOOR_HOURS.map((h, i) => (
            <button key={h} onClick={() => setHourIdx(i)} className={`num rounded-full px-7 py-2.5 text-[24px] font-bold ${i === hourIdx ? 'bg-white text-[#0E0F11]' : 'text-white/70'}`}>{h}시</button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
