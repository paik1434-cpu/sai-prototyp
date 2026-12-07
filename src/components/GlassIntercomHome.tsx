import { motion } from 'framer-motion';
import { Activity, ArrowUpRight, BellRing, Check, ChevronRight, ClipboardList, Compass, ExternalLink, EyeOff, HeartHandshake, Lock, MessageCircleQuestion, Moon, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { DbGauge } from './DbGauge';
import { UnitStage } from './UnitStage';
import { FacadeStage } from './FacadeStage';
import { StepTracker } from './StepTracker';
import { SaiPostResult } from './SaiPostCard';
import { FLOOR_DB, FLOOR_HOURS, ROOM_LABEL, THRESHOLD, type Room } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor, dbWord } from '../lib/db';
import { ROOMS, buildingAvg, parseUnit, unitHours, unitRooms } from '../lib/unitData';
import { SOUNDS } from '../lib/composeMessage';
import type { Complaint, ReplyType } from '../lib/types';

export const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;
export const rise = (i: number) => ({ initial: { opacity: 0, y: 28, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { ...spring, delay: 0.12 + i * 0.07 } });
export const LIVING_SRC = `${import.meta.env.BASE_URL}renders/living.jpg`;
export const PINK = 'linear-gradient(160deg, #D9CDFB 0%, #C4B2F4 100%)';

const STEP_TITLE: Record<string, string> = {
  received: '민원이 접수됐어요', reviewed: '관리사무소가 확인했어요', delivered: '위층에 전해졌어요',
  replied: '위층에서 답장이 왔어요', closed: '민원이 마무리됐어요', escalate: '아직 답이 없어요 · 다음 단계를 안내해요',
};
const DIRECTION: Record<string, string | undefined> = { '702': '위쪽 72%', '703': '위쪽 54% · 옆쪽 31%' };

const BAR = 84; // 막대 최대 높이(px)
const EVENTS: Record<string, [string, string, number][]> = {
  '802': [['21:14', '거실 · 쿵쿵 소리', 58], ['20:32', '아이방 · 물건 떨어짐', 53], ['07:40', '주방 · 의자 끄는 소리', 44]],
  '702': [['21:40', '위쪽 · 쿵 소리', 47], ['22:05', '위쪽 · 발걸음', 44], ['08:10', '옆쪽 · 문 닫힘', 37]],
  '703': [['21:40', '위쪽 · 쿵 소리', 42], ['22:10', '옆쪽 · 문 닫힘', 38], ['07:55', '위쪽 · 발걸음', 36]],
};

/** 오늘 우리 집에 크게 기록된 소리(크기만) */
function RecentTile({ unit, i, go, limit = 3 }: { unit: string; i: number; go: Go; limit?: number }) {
  return (
    <Tile i={i} className="flex min-h-0 flex-1 flex-col">
      <p className="flex items-center justify-between text-[17px] font-bold text-white/60"><span className="flex items-center gap-2"><Activity size={20} /> 오늘</span>
        <button onClick={() => go('log')} className="flex items-center text-[16px] text-white/70">기록 <ArrowUpRight size={18} /></button></p>
      <ul className="mt-2 flex min-h-0 flex-1 flex-col justify-around gap-1 overflow-hidden">
        {EVENTS[unit].slice(0, limit).map(([t, l, v]) => (
          <li key={t} className="flex items-center justify-between rounded-[16px] bg-white/[0.06] px-4 py-2 text-[18px]">
            <span><span className="num text-white/55">{t}</span> {l}</span><b className="num" style={{ color: dbColor(v) }}>{v}dB</b>
          </li>
        ))}
      </ul>
    </Tile>
  );
}

type Go =(t: 'home' | 'complaint' | 'post' | 'log') => void;

/** 인터폰 홈: 키오스크 집 화면(GlassUnitView)과 같은 문법 + 우리 집만의 사적 타일 */
export function GlassIntercomHome({ unit, room, setRoom, hourIdx, setHourIdx, mine, incoming, go, toast }: {
  unit: string; room: Room; setRoom: (r: Room) => void; hourIdx: number; setHourIdx: (i: number) => void;
  mine?: Complaint; incoming?: Complaint; go: Go; toast: (m: string) => void;
}) {
  const data = unitRooms(unit);
  const dbs = Object.fromEntries(ROOMS.map((r) => [r, data[r][hourIdx]])) as Record<Room, number>;
  const hours = unitHours(unit);
  const [scene, setScene] = useState<'home' | 'building'>(new URLSearchParams(location.hash.split('?')[1] ?? '').get('scene') === 'building' ? 'building' : 'home');
  const mode = unit === '802' ? 'upstairs' : unit === '702' ? 'downstairs' : 'neighbor';
  const col = dbColor(dbs[room]);

  return (
    <div className="grid h-full grid-cols-[1fr_392px] gap-5">
      {/* 왼쪽: 조감도 + 시간대 막대 */}
      <motion.section {...rise(0)} className="spot relative flex min-w-0 flex-col overflow-hidden rounded-[40px] border border-white/15 bg-black/25">
        <div className="relative z-10 flex items-start justify-between px-7 pt-5">
          {scene === 'building' ? (
            <div>
              <p className="text-[34px] font-bold leading-tight">{parseUnit(unit).floor}층 <span className="num" style={{ color: dbColor(FLOOR_DB[parseUnit(unit).floor][hourIdx]) }}>{FLOOR_DB[parseUnit(unit).floor][hourIdx]}dB</span>
                <span className="ml-2 text-[20px] font-medium text-white/60">동 평균 {buildingAvg(hourIdx)}dB</span></p>
              <p className="mt-0.5 text-[17px] text-white/60">층 평균 · {FLOOR_HOURS[hourIdx]}시</p>
            </div>
          ) : (
          <div>
            <p className="text-[34px] font-bold leading-tight">{ROOM_LABEL[room]} <span className="num" style={{ color: col }}>{dbs[room]}dB</span>
              <span className="ml-2 text-[20px] font-medium text-white/60">{dbWord(dbs[room])}</span></p>
            <p className="mt-0.5 text-[17px] text-white/60">{mode === 'upstairs' ? '우리 집에서 난 소리' : '우리 집에 들린 소리'} · {FLOOR_HOURS[hourIdx]}시</p>
          </div>
          )}
          <div className="glass relative flex rounded-full border border-white/20 p-1 text-[18px] font-bold" role="tablist">
            {([['building', '우리 동'], ['home', '우리 집']] as const).map(([k, l]) => (
              <button key={k} data-guide={`scene-${k}`} role="tab" aria-selected={scene === k} onClick={() => setScene(k)} className={`relative rounded-full px-5 py-2 ${scene === k ? 'text-[#0E0F11]' : 'text-white/70'}`}>
                {scene === k && <motion.span layoutId="scene-pill" transition={spring} className="absolute inset-0 rounded-full bg-white" />}
                <span className="relative">{l}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
          {scene === 'home' ? (
            <motion.div key="home" initial={{ scale: 1.2, y: -24, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex items-center justify-center px-5 py-2">
              <div style={{ height: '100%', aspectRatio: '1.6', maxWidth: '100%' }} className="flex items-center">
                <UnitStage unit={unit} hourIdx={hourIdx} room={room} onRoom={setRoom} chip={DIRECTION[unit]} intro />
              </div>
            </motion.div>
          ) : (
            <motion.div key="bld" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0 flex gap-5 px-5 pb-3 pt-2">
              <div className="relative w-[250px] shrink-0 overflow-hidden rounded-[28px] border border-white/10">
                <FacadeStage hourIdx={hourIdx} selected={null} onSelect={() => {}} mine={unit} zoom={6} fit={[0.03, 0.97]} labels={false} interactive={(u) => u === unit} onOpen={() => setScene('home')} />
              </div>
              <BuildingCompare unit={unit} hourIdx={hourIdx} onHome={() => setScene('home')} />
            </motion.div>
          )}
        </div>
        {/* 시간대별 막대 = 시간 선택 */}
        <div className="mx-5 mb-5 rounded-[28px] border border-white/10 bg-white/[0.06] px-5 pb-3 pt-3">
          <p className="flex items-center gap-2 text-[17px] font-bold text-white/65"><Volume2 size={20} /> 시간대별 dB</p>
          <div data-guide="ic-hours" className="relative mt-1 flex h-[118px] items-end gap-3" role="radiogroup" aria-label="시간대">
            <span className="absolute left-0 right-0 border-t-2 border-dashed border-white/25" style={{ bottom: ((THRESHOLD - 28) / 35) * BAR }} />
            {hours.map((v, i) => (
              <button key={i} data-guide={`ic-hour-${i}`} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)} className="relative flex h-full flex-1 flex-col items-center justify-end gap-0.5 active:scale-95">
                <span className="num text-[17px] font-bold" style={{ color: dbColor(v) }}>{v}</span>
                <motion.span initial={{ height: 0 }} animate={{ height: Math.max(8, ((v - 28) / 35) * BAR) }} transition={{ ...spring, delay: 0.4 + i * 0.05 }}
                  className="w-full rounded-[10px]" style={{ background: `linear-gradient(180deg, ${dbColor(v)}, ${dbColor(v)}77)`, opacity: i === hourIdx ? 1 : 0.45 }} />
              </button>
            ))}
          </div>
          <div className="mt-1 flex gap-3">{FLOOR_HOURS.map((h, i) => <span key={h} className={`num flex-1 text-center text-[16px] ${i === hourIdx ? 'font-bold text-white' : 'text-white/50'}`}>{h}시</span>)}</div>
        </div>
      </motion.section>

      {/* 오른쪽: 게이지 + 사적 타일 */}
      <div className="flex min-h-0 flex-col gap-4">
        <motion.div {...rise(1)} className="relative flex items-center gap-2 overflow-hidden rounded-[36px] border border-white/15 bg-white/[0.07] py-1 pl-1 pr-5">
          {room === 'living' ? (
            <>
              <motion.img key="living" src={LIVING_SRC} alt="" aria-hidden initial={{ scale: 1.15, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '60% 55%' }} />
              <span className="absolute inset-0 bg-gradient-to-r from-[#0b0c12]/85 via-[#0b0c12]/55 to-[#0b0c12]/70" />
              <span className="absolute inset-0 mix-blend-color opacity-50" style={{ background: col }} />
            </>
          ) : <span className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(70% 80% at 20% 100%, ${col}55, transparent)` }} />}
          <div className="relative shrink-0" data-guide="gauge"><DbGauge db={dbs[room]} size={190} label={ROOM_LABEL[room]} /></div>
          <div className="relative min-w-0">
            <p className="text-[17px] font-bold text-white/60">방향</p>
            <p className="flex items-center gap-1.5 text-[22px] font-bold leading-tight text-peach"><Compass size={22} className="shrink-0" />{mode === 'upstairs' ? '우리 집 안' : DIRECTION[unit]}</p>
            <p className="mt-2 flex items-center gap-1.5 text-[15px] font-bold text-white/60"><Lock size={15} /> dB만 기록</p>
          </div>
        </motion.div>
        {mode === 'downstairs' && mine && <DownTiles c={mine} go={go} toast={toast} />}
        {mode === 'upstairs' && <UpTiles c={incoming} go={go} toast={toast} />}
        {mode === 'neighbor' && <NeighborTiles unit={unit} go={go} toast={toast} />}
        <RecentTile unit={unit} i={4} go={go} limit={mode === 'downstairs' ? 1 : 3} />
      </div>
    </div>
  );
}

function Tile({ i, className = '', children, onClick, pink }: { i: number; className?: string; children: React.ReactNode; onClick?: () => void; pink?: boolean }) {
  const cls = `relative block w-full overflow-hidden rounded-[36px] p-5 text-left ${pink ? 'text-[#0E0F11] shine' : 'spot border border-white/15 bg-white/[0.07]'} ${className}`;
  const style = pink ? { background: PINK } : undefined;
  return onClick
    ? <motion.button {...rise(i)} whileTap={{ scale: 0.97 }} onClick={onClick} className={cls} style={style}>{children}</motion.button>
    : <motion.div {...rise(i)} className={cls} style={style}>{children}</motion.div>;
}

/* 702 아랫집: 민원 4단계 + 배려 답장 + 배려 신호 */
function DownTiles({ c, go, toast }: { c: Complaint; go: Go; toast: (m: string) => void }) {
  const ack = useSai((s) => s.acknowledge);
  const replied = c.step === 'replied' || c.step === 'closed';
  return (
    <>
      <Tile i={2} onClick={() => go('complaint')} className={c.step === 'replied' && !c.acknowledged ? 'ring-2 ring-orange/70' : ''}>
        <p className="flex items-center justify-between text-[17px] font-bold text-white/60"><span className="flex items-center gap-2"><ClipboardList size={20} /> 민원</span><ChevronRight size={22} /></p>
        <p className="mt-0.5 text-[24px] font-bold leading-tight">{STEP_TITLE[c.step]}</p>
        <div className="mt-3"><StepTracker complaint={c} size="sm" /></div>
      </Tile>
      {replied ? (
        <Tile i={3} pink className="flex flex-col">
          <p className="flex items-center gap-2 text-[17px] font-bold"><HeartHandshake size={22} /> 위층의 배려 답장</p>
          <p className="mt-1 text-[24px] font-bold leading-snug">“{c.reply?.text}”</p>
          <button onClick={() => { ack(c.id); toast('확인했어요 · 위층에 고마움이 전해져요'); }} disabled={c.acknowledged}
            className={`mt-3 rounded-full py-3.5 text-[21px] font-bold active:scale-95 ${c.acknowledged ? 'bg-white/50' : 'bg-[#0E0F11] text-white'}`}>{c.acknowledged ? '확인 완료 · 고마워요' : '확인했어요'}</button>
        </Tile>
      ) : (
        <SignalTile toast={toast} />
      )}
    </>
  );
}

/* 802 위층: 받은 항의 메시지 + 배려 답장 */
function UpTiles({ c, go, toast }: { c?: Complaint; go: Go; toast: (m: string) => void }) {
  const reply = useSai((s) => s.reply);
  const review = useSai((s) => s.review);
  const deliver = useSai((s) => s.deliver);
  const all = useSai((s) => s.complaints);
  const signal = useSai((s) => s.signals.find((x) => x.to === '802' && !x.seen));
  const seen = useSai((s) => s.markSignalsSeen);
  const waiting = c && (c.step === 'delivered' || c.step === 'escalate');
  const send = (t: ReplyType) => { if (c) { reply(c.id, t); toast('답장을 보냈어요 · 고마워요'); } };
  const demo = () => { const x = all.find((k) => k.fromUnit === '702'); if (x) { if (x.step === 'received') review(x.id, '802'); deliver(x.id); } };
  return (
    <>
      {signal && (
        <Tile i={2} className="!bg-[#C9B8F5]/20 ring-2 ring-lavender/60">
          <p className="flex items-center gap-2 text-[17px] font-bold text-lavender"><Moon size={20} /> 배려등이 켜졌어요 <span className="num text-white/55">{signal.at}</span></p>
          <p className="mt-1 text-[22px] font-bold">아랫집이 ‘{signal.text}’ 신호를 보냈어요</p>
          <button onClick={() => seen('802')} className="mt-2 w-full rounded-full bg-lavender py-2.5 text-[20px] font-bold text-[#0E0F11] active:scale-95">확인했어요</button>
        </Tile>
      )}
      <Tile i={3} pink className="flex flex-col">
        <p className="flex items-center justify-between text-[17px] font-bold"><span className="flex items-center gap-2"><MessageCircleQuestion size={22} /> 받은 메시지</span>
          <button onClick={() => go('complaint')} className="flex items-center text-[16px] opacity-75">자세히 <ArrowUpRight size={18} /></button></p>
        {c ? (
          <>
            <p className="mt-1 text-[23px] font-bold leading-snug">아랫집에서 불편했던 시간을 알려 왔어요</p>
            <p className="num mt-1 text-[26px] font-bold">{c.timeRange}</p>
            <p className="text-[18px] font-medium opacity-80">{SOUNDS[c.soundType].phrase} · 관리사무소 확인됨</p>
            {waiting ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button data-sfx="send" onClick={() => send('careful')} className="col-span-2 rounded-full bg-[#0E0F11] py-3 text-[21px] font-bold text-white active:scale-95">조심할게요</button>
                <button onClick={() => send('notMe')} className="rounded-full bg-white/55 py-2.5 text-[17px] font-bold active:scale-95">그 시간엔 없었어요</button>
                <button onClick={() => send('askMore')} className="rounded-full bg-white/55 py-2.5 text-[17px] font-bold active:scale-95">다른 시간도 알려 주세요</button>
              </div>
            ) : <p className="mt-3 rounded-[20px] bg-black/45 p-3 text-[19px] font-bold text-white">답장을 보냈어요 · “{c.reply?.text}”</p>}
          </>
        ) : (
          <>
            <p className="mt-1 text-[23px] font-bold leading-snug">받은 메시지가 없어요</p>
            <p className="text-[17px] font-medium opacity-75">관리사무소가 확인한 내용만 이곳에 도착해요. 보낸 세대는 표시되지 않아요.</p>
            <button onClick={demo} className="mt-3 rounded-full bg-white/55 py-2.5 text-[17px] font-bold active:scale-95">시연 · 관리사무소에서 전달하기</button>
          </>
        )}
      </Tile>
    </>
  );
}

/* 703 옆집: 사이포스트 + 배려 신호 */
function NeighborTiles({ unit, go, toast }: { unit: string; go: Go; toast: (m: string) => void }) {
  const post = useSai((s) => s.saiPosts[0]);
  const answer = useSai((s) => s.answerPost);
  const answered = post.answeredBy.includes(unit);
  return (
    <>
      <Tile i={2} pink className="flex flex-col">
        <p className="flex items-center justify-between text-[17px] font-bold"><span className="flex items-center gap-2"><MessageCircleQuestion size={22} /> 사이포스트 · {post.where}</span>
          <button onClick={() => go('post')} className="flex items-center text-[16px] opacity-75">전체 <ArrowUpRight size={18} /></button></p>
        <p className="mt-1 text-[25px] font-bold leading-snug"><span className="num">{post.at}</span>쯤 {post.sound}, 같은 시간에 들으셨나요?</p>
        {answered ? <div className="mt-3 rounded-[20px] bg-black/45 p-3 text-white"><SaiPostResult post={post} size={17} /></div> : (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {([['heard', '저도 들었어요'], ['me', '이때는 저예요'], ['unsure', '잘 모르겠어요']] as const).map(([k, l], i) => (
              <button key={k} onClick={() => { answer(post.id, unit, k); toast('응답이 익명으로 전해졌어요'); }} className={`rounded-[20px] py-3 text-[17px] font-bold leading-tight active:scale-95 ${i === 0 ? 'bg-[#0E0F11] text-white' : 'bg-white/55'}`}>{l}</button>
            ))}
          </div>
        )}
      </Tile>
    </>
  );
}

/** 인터폰 ‘우리 동’ — 위층 · 우리 층 · 아래층을 층 평균으로만 비교해요 (다른 집은 구분하지 않아요) */
function BuildingCompare({ unit, hourIdx, onHome }: { unit: string; hourIdx: number; onHome: () => void }) {
  const f = parseUnit(unit).floor;
  const rows = [[f + 1, '위층'], [f, '우리 층'], [f - 1, '아래층']].filter(([n]) => FLOOR_DB[n as number]) as [number, string][];
  const b = buildingAvg(hourIdx);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      {rows.map(([n, l], r) => {
        const v = FLOOR_DB[n][hourIdx], me = n === f;
        return (
          <motion.div key={n} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + r * 0.07 }}
            className={`rounded-[24px] border px-5 py-3 ${me ? 'border-[#C9B8F5]/70 bg-[#C9B8F5]/12' : 'border-white/10 bg-white/[0.05]'}`}>
            <div className="flex items-baseline justify-between">
              <p className="text-[20px] font-bold">{l} <span className="num text-white/50">{n}F</span></p>
              <p className="num text-[28px] font-bold" style={{ color: dbColor(v) }}>{v}<span className="text-[16px]">dB</span></p>
            </div>
            <div className="mt-2 flex gap-1.5">
              {FLOOR_DB[n].map((x, i) => (
                <span key={i} className="num flex h-[30px] flex-1 items-center justify-center rounded-[8px] text-[14px] font-bold"
                  style={{ background: `${dbColor(x)}${x > THRESHOLD ? 'cc' : '44'}`, color: x > THRESHOLD ? '#0E0F11' : '#fff', outline: i === hourIdx ? '2px solid #fff' : 'none' }}>{x}</span>
              ))}
            </div>
          </motion.div>
        );
      })}
      <div className="mt-auto flex items-center justify-between gap-3 rounded-[24px] bg-white/[0.06] px-5 py-3">
        <p className="text-[18px] text-white/70">7동 평균 <b className="num text-white">{b}dB</b> · 층 평균만 보여요</p>
        <button onClick={onHome} data-guide="scene-home" className="whitespace-nowrap rounded-full bg-white px-5 py-2 text-[18px] font-bold text-[#0E0F11]">우리 집 보기</button>
      </div>
    </div>
  );
}

/** 아랫집 → 윗집 ‘쉿’ 신호 (홍보 영상 04 장면): 큰 종 버튼 하나. 보내면 링이 퍼지고, 윗집 월패드(#/intercom/802)에 🔔 만 떠요 */
function SignalTile({ toast }: { toast: (m: string) => void }) {
  const send = useSai((s) => s.sendSignal);
  const sig = useSai((s) => s.signals.find((x) => x.to === '802'));
  const waiting = !!sig && !sig.seen;
  const [ring, setRing] = useState(0);
  return (
    <Tile i={3} pink className="flex items-center gap-5">
      <motion.button data-guide="bell" data-sfx="send" whileTap={{ scale: 0.9 }} aria-label="윗집에 조용히 신호 보내기"
        onClick={() => { if (send('702', '잠시 조용히 부탁해요')) { setRing((r) => r + 1); toast('보냈어요 · 익명'); } else toast('윗집이 확인하면 다시 보낼 수 있어요'); }}
        className="relative flex h-[112px] w-[112px] shrink-0 items-center justify-center rounded-full bg-[#0E0F11] text-white">
        {[0, 0.25].map((d) => ring > 0 && (
          <motion.span key={`${ring}-${d}`} className="pointer-events-none absolute inset-0 rounded-full border-4 border-[#0E0F11]"
            initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.9, delay: d }} />
        ))}
        {waiting ? <Check size={52} strokeWidth={3} /> : <BellRing size={52} />}
      </motion.button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[26px] font-bold leading-tight"><Moon size={24} /> {waiting ? '보냈어요' : '쉿 신호'}</p>
        <p className="mt-1 flex items-center gap-2 text-[17px] font-bold opacity-70"><EyeOff size={18} /> 익명 · 윗집 월패드</p>
      </div>
      <a href="#/intercom/802" target="_blank" rel="noreferrer" aria-label="윗집 월패드 화면 열기" data-sfx="open"
        className="group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/50 focus-visible:outline-2">
        <ExternalLink size={22} />
        <span role="tooltip" className="pointer-events-none absolute bottom-full right-0 mb-2 hidden whitespace-nowrap rounded-full bg-[#0E0F11] px-3 py-1 text-[14px] font-bold text-white group-hover:block group-focus-visible:block">윗집 월패드 열기</span>
      </a>
    </Tile>
  );
}
