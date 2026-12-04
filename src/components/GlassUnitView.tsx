import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, MessageCircleQuestion, ShieldCheck, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DbGauge } from './DbGauge';
import { SaiPostResult } from './SaiPostCard';
import { FLOOR_DB, FLOOR_HOURS, THRESHOLD } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor, dbWord } from '../lib/db';
import { buildingAvg, parseUnit, unitAvg, unitAvgHours } from '../lib/unitData';
import { play } from '../lib/sfx';

const BASE = import.meta.env.BASE_URL;
/** 블렌더 1인칭 영상: 밤의 아파트 창문으로 다가가 유리를 지나 거실 앞까지 (엘리베이터·인터폰 영상과 같은 문법) */
export const WINDOW_VIDEO = `${BASE}renders/window_enter.mp4`;
export const WINDOW_POSTER = `${BASE}renders/window_poster.jpg`;

const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;
const ease = [0.22, 1, 0.36, 1] as const;
const tile = (i: number) => ({ initial: { opacity: 0, y: 36 }, animate: { opacity: 1, y: 0 }, transition: { ...spring, delay: 0.15 + i * 0.07 } });
const BAR = 170;

/**
 * 키오스크(공용 · 서서 보는 화면) 집 화면.
 * 공용 화면이라 방 구분 없이 ‘집 전체 평균’만 보여요. 방별 소리는 그 집 인터폰에서만 볼 수 있어요.
 * 들어가는 장면은 엘리베이터·인터폰처럼 블렌더 1인칭 영상(레터박스 + 자막) → 끝나면 UI.
 */
export function GlassUnitView({ unit, hourIdx, setHourIdx, onBack }: { unit: string; hourIdx: number; setHourIdx: (i: number) => void; onBack: () => void }) {
  const { floor, line } = parseUnit(unit);
  const avg = unitAvg(unit, hourIdx);
  const hours = unitAvgHours(unit);
  const floorAvg = FLOOR_DB[floor]?.[hourIdx] ?? avg;
  const bldAvg = buildingAvg(hourIdx);
  const col = dbColor(avg);
  const posts = useSai((s) => s.saiPosts);
  const answer = useSai((s) => s.answerPost);
  const post = posts.find((p) => p.where.includes(`${line}호 라인`)) ?? posts[0];
  const done = post?.answeredBy.includes('702');

  const [phase, setPhase] = useState<'cinema' | 'ui'>('cinema');
  const toUi = () => setPhase((p) => { if (p === 'cinema') play('open'); return 'ui'; });
  useEffect(() => { const id = setTimeout(toUi, 7500); return () => clearTimeout(id); }, []); // 영상이 없어도 넘어가요

  const cmp = (v: number) => (avg <= v - 2 ? '보다 조용해요' : avg >= v + 2 ? '보다 조금 커요' : '와 비슷해요');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 z-10 overflow-hidden bg-black">
      {/* 블렌더 영상 → 끝나면 그대로 멈춘 채 어두워져 배경이 돼요 (흐림 애니메이션 없이 위에 어둠 막만 올려서 가벼워요) */}
      <video src={WINDOW_VIDEO} poster={WINDOW_POSTER} autoPlay muted playsInline onEnded={toUi} onError={toUi}
        className="absolute inset-0 h-full w-full object-cover" />
      <motion.div className="pointer-events-none absolute inset-0 bg-[#070910]" initial={{ opacity: 0 }} animate={{ opacity: phase === 'ui' ? 0.78 : 0 }} transition={{ duration: 0.9, ease }} />

      {/* 영화 띠 + 자막 */}
      <AnimatePresence>
        {phase === 'cinema' && (
          <motion.div key="cine" className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.4 } }} onClick={toUi}>
            <motion.div className="absolute inset-x-0 top-0 bg-black" initial={{ height: 230 }} animate={{ height: 120 }} transition={{ duration: 1.4, ease: 'easeOut' }} />
            <motion.div className="absolute inset-x-0 bottom-0 bg-black" initial={{ height: 230 }} animate={{ height: 120 }} transition={{ duration: 1.4, ease: 'easeOut' }} />
            <motion.div className="pointer-events-none absolute bottom-[170px] left-12 text-white" initial={{ opacity: 0, x: -30 }} animate={{ opacity: [0, 1, 1, 0], x: 0 }}
              transition={{ duration: 4.2, times: [0, 0.15, 0.8, 1], delay: 0.5 }}>
              <p className="text-[26px] font-bold tracking-[0.3em] text-white/60">7동 · {floor}F · {line}호 라인</p>
              <p className="mt-2 text-[72px] font-bold leading-tight">{unit}호 앞이에요</p>
            </motion.div>
            <p className="absolute bottom-10 right-12 text-[22px] text-white/45">화면을 누르면 건너뛰어요</p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* 창을 지나는 순간의 따뜻한 빛 (파사드 줌에서 이어져요) */}
      <motion.div className="pointer-events-none absolute inset-0 z-30" style={{ background: 'radial-gradient(60% 45% at 50% 40%, #fff6e8, #ffcf96 40%, #6b4a2c 75%, #1a1410)' }}
        initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }} />

      {phase === 'ui' && (
        <div className="absolute inset-0 flex flex-col px-10 pb-[180px] pt-10 text-white">
          {/* 머리글 */}
          <motion.header {...tile(0)} className="flex items-center gap-5">
            <button data-sfx="back" onClick={onBack} aria-label="우리 동으로" className="glass flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full border border-white/20"><ArrowLeft size={36} /></button>
            <div className="min-w-0 flex-1">
              <p className="text-[24px] font-bold text-white/60">7동 · {floor}F · {line}호 라인</p>
              <p className="text-[48px] font-bold leading-tight">{unit}호 · 집 전체 소리</p>
            </div>
            <div className="glass rounded-full border border-white/20 px-6 py-3"><p className="num text-[34px] font-bold leading-none">21:42</p></div>
          </motion.header>

          {/* 큰 게이지 + 비교 */}
          <motion.section {...tile(1)} className="spot relative mt-8 flex items-center gap-8 overflow-hidden rounded-[56px] border border-white/20 bg-white/[0.08] p-8">
            <span className="pointer-events-none absolute inset-0 opacity-70" style={{ background: `radial-gradient(55% 80% at 20% 60%, ${col}40, transparent)` }} />
            <div className="relative shrink-0"><DbGauge db={avg} size={380} label={`${unit}호 집 전체 평균`} /></div>
            <div className="relative min-w-0 flex-1">
              <p className="text-[28px] font-bold text-white/65">{FLOOR_HOURS[hourIdx]}시 · 집 전체 평균</p>
              <p className="mt-1 text-[76px] font-bold leading-none" style={{ color: col }}><span className="num">{avg}</span><span className="text-[40px]">dB</span></p>
              <p className="mt-2 text-[40px] font-bold">{dbWord(avg)}</p>
              <div className="mt-6 space-y-3">
                {[[`${floor}층 평균`, floorAvg], ['7동 평균', bldAvg]].map(([l, v]) => (
                  <div key={l as string} className="flex items-center justify-between rounded-[24px] bg-black/30 px-6 py-4 text-[28px]">
                    <span className="text-white/70">{l} <b className="num text-white">{v}dB</b></span>
                    <span className="font-bold" style={{ color: dbColor(avg) }}>{cmp(v as number)}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* 시간대별 평균 = 시간 선택 */}
          <motion.section {...tile(2)} className="mt-6 flex flex-col rounded-[48px] border border-white/15 bg-white/[0.07] p-8">
            <p className="flex items-center gap-3 text-[30px] font-bold text-white/80"><Volume2 size={32} /> 시간대별 집 전체 평균</p>
            <p className="text-[22px] text-white/50">막대를 누르면 그 시간으로 바뀌어요 · 점선은 기준 {THRESHOLD}dB</p>
            <div className="relative mt-6 flex items-end gap-4" style={{ height: BAR + 40 }} role="radiogroup" aria-label="시간대">
              <span className="absolute left-0 right-0 border-t-2 border-dashed border-white/30" style={{ bottom: ((THRESHOLD - 28) / 18) * BAR }} />
              {hours.map((v, i) => (
                <button key={i} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)} className="relative flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="num text-[28px] font-bold" style={{ color: dbColor(v) }}>{v}</span>
                  <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...spring, delay: 0.35 + i * 0.05 }}
                    className="w-full origin-bottom rounded-[16px]" style={{ height: Math.max(12, ((v - 28) / 18) * BAR), background: `linear-gradient(180deg, ${dbColor(v)}, ${dbColor(v)}88)`, opacity: i === hourIdx ? 1 : 0.4 }} />
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-4">{FLOOR_HOURS.map((h, i) => <span key={h} className={`num flex-1 text-center text-[24px] ${i === hourIdx ? 'font-bold text-white' : 'text-white/55'}`}>{h}시</span>)}</div>
          </motion.section>

          {/* 사이포스트 */}
          {post && (
            <motion.section {...tile(3)} className="shine mt-6 rounded-[48px] p-8 text-[#0E0F11]" style={{ background: 'linear-gradient(135deg, #f7a8e0 0%, #b99cf7 50%, #7aa7f7 100%)' }}>
              <p className="flex items-center gap-2 text-[24px] font-bold"><MessageCircleQuestion size={28} /> 사이포스트 · {post.where}</p>
              <p className="mt-1 text-[36px] font-bold leading-tight"><span className="num">{post.at}</span>쯤 {post.sound}, 같은 시간에 들으셨나요?</p>
              {done ? <div className="mt-3 rounded-[24px] bg-black/45 p-4 text-white"><SaiPostResult post={post} size={22} /></div> : (
                <div className="mt-5 flex gap-3">
                  {([['heard', '저도 들었어요'], ['me', '이때는 저예요'], ['unsure', '잘 모르겠어요']] as const).map(([k, l], i) => (
                    <button key={k} data-sfx="send" onClick={() => answer(post.id, '702', k)} className={`flex-1 rounded-full py-5 text-[28px] font-bold ${i === 0 ? 'bg-[#0E0F11] text-white' : 'bg-white/55'}`}>{l}</button>
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {/* 공용 화면 안내 */}
          <motion.p {...tile(4)} className="mt-auto flex items-center justify-center gap-3 text-[24px] text-white/55">
            <ShieldCheck size={28} /> 공용 화면이라 집 전체 평균만 보여요 · 방별 소리는 그 집 인터폰에서만 볼 수 있어요
          </motion.p>
        </div>
      )}
    </motion.div>
  );
}
