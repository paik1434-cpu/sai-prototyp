import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Building2, HeartHandshake, Megaphone, MessageCircleQuestion, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DeviceFrame } from '../components/DeviceFrame';
import { FacadeStage } from '../components/FacadeStage';
import { UnitStage } from '../components/UnitStage';
import { GlassDock } from '../components/GlassDock';
import { DbGauge } from '../components/DbGauge';
import { SaiPostResult } from '../components/SaiPostCard';
import { PanelScreen } from './Panel';
import { FLOOR_HOURS, ROOM_LABEL, THRESHOLD, type Room } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor, dbWord } from '../lib/db';
import { ROOMS, parseUnit, unitHours, unitRooms } from '../lib/unitData';

type Sheet = null | 'panel';

/** 1F 엘리베이터 키오스크 — 블렌더 렌더 아파트 → 호수 줌인 → 그 집의 시간대별 dB · 사이포스트 */
export default function Kiosk() {
  return (
    <DeviceFrame width={1080} height={1620} kind="panel" label="1F 엘리베이터 키오스크">
      <KioskScreen />
    </DeviceFrame>
  );
}

function KioskScreen() {
  const [hourIdx, setHourIdx] = useState(3);
  const [qs] = useSearchParams();
  const [sel, setSel] = useState<string | null>(qs.get('unit'));
  const [open, setOpen] = useState<string | null>(qs.get('unit')); // 줌인이 끝나 집 화면이 열린 호수
  const [sheet, setSheet] = useState<Sheet>(null);
  const back = () => { setOpen(null); setSel(null); };
  return (
    <div className="stage-dark relative h-full w-full overflow-hidden text-white">
      <FacadeStage hourIdx={hourIdx} selected={sel} onSelect={setSel} onOpen={setOpen} />
      {/* 상단 바 */}
      <header className="glass-ink absolute left-10 right-10 top-10 flex items-center justify-between rounded-[32px] border border-white/15 px-8 py-5">
        <div>
          <p className="text-[22px] font-bold text-sage">사이 · 7동 엘리베이터 홀</p>
          <p className="text-[30px] font-bold">{open ? `${open}호` : '우리 동 소리 지도'}</p>
          {!open && <p className="text-[20px] text-sub">창문을 누르면 그 집으로 줌인 · 크기(dB)만 보여요</p>}
        </div>
        <div className="flex items-center gap-6 text-[22px]">
          {[['#8FC7B1', '조용'], ['#F7B98F', '조금'], ['#FF8A3D', '크게']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-2"><span className="h-4 w-4 rounded-full" style={{ background: c }} />{l}</span>
          ))}
          <span className="num text-[28px] font-bold text-sub">21:42</span>
        </div>
      </header>

      {/* 앞면 안내 + 시간 선택 */}
      <AnimatePresence>
        {!sel && (
          <motion.div key="front" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-x-10 bottom-[225px] flex flex-col items-center gap-5">
            <div className="glass-ink flex gap-3 rounded-full border border-white/15 p-2.5" role="radiogroup" aria-label="시간">
              {FLOOR_HOURS.map((h, i) => (
                <button key={h} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)}
                  className={`num rounded-full px-8 py-3 text-[28px] font-bold ${i === hourIdx ? 'bg-white text-screen' : 'text-sub'}`}>{h}시</button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 집 화면 */}
      <AnimatePresence>
        {open && <UnitView key={open} unit={open} hourIdx={hourIdx} setHourIdx={setHourIdx} onBack={back} />}
      </AnimatePresence>

      {/* 하단 독 */}
      <div className="absolute inset-x-0 bottom-12 flex justify-center">
        <GlassDock items={[
          { id: 'home', label: '우리 동', icon: <Building2 size={46} />, active: !open, onClick: back },
          { id: 'report', label: '소음 신고', icon: <Megaphone size={46} />, onClick: () => setSheet('panel') },
          { id: 'post', label: '사이포스트', icon: <MessageCircleQuestion size={46} />, onClick: () => setSheet('panel') },
          { id: 'care', label: '배려시간', icon: <HeartHandshake size={46} />, onClick: () => setSheet('panel') },
          { id: 'counsel', label: '상담 안내', icon: <Phone size={46} />, onClick: () => setSheet('panel') },
        ]} />
      </div>

      <AnimatePresence>
        {sheet && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.92, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative overflow-hidden rounded-[44px] border border-white/20 bg-[#0E0F11]" style={{ width: 448 * 2, height: 668 * 2 }}>
              <div style={{ width: 448, height: 668, transform: 'scale(2)', transformOrigin: 'top left' }}><PanelScreen /></div>
              <button onClick={() => setSheet(null)} aria-label="닫기" className="glass absolute right-5 top-5 flex h-14 w-14 items-center justify-center rounded-full"><X size={30} /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UnitView({ unit, hourIdx, setHourIdx, onBack }: { unit: string; hourIdx: number; setHourIdx: (i: number) => void; onBack: () => void }) {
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
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}
      className="absolute inset-0 z-10 overflow-hidden pt-[170px]" style={{ background: 'radial-gradient(120% 70% at 50% 18%, #1d2540 0%, #0b0d14 70%)' }}>
      <button onClick={onBack} className="glass-ink absolute left-10 top-[132px] z-10 flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-[24px] font-bold"><ArrowLeft size={28} /> 우리 동</button>
      <div className="absolute right-10 top-[132px] z-10 flex gap-2 rounded-full border border-white/15 bg-black/40 p-2">
        {FLOOR_HOURS.map((h, i) => (
          <button key={h} onClick={() => setHourIdx(i)} className={`num rounded-full px-5 py-2 text-[24px] font-bold ${i === hourIdx ? 'bg-white text-screen' : 'text-sub'}`}>{h}시</button>
        ))}
      </div>
      <motion.div initial={{ scale: 1.15, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }} className="px-12 pt-8">
        <UnitStage unit={unit} hourIdx={hourIdx} room={room} onRoom={setRoom} big />
      </motion.div>

      <div className="absolute inset-x-10 bottom-[250px] grid grid-cols-[360px_1fr] gap-6">
        <div className="glass flex flex-col items-center rounded-[36px] border border-white/15 p-5">
          <DbGauge db={rooms[room]} size={300} label={`${unit}호 ${ROOM_LABEL[room]}`} />
          <p className="-mt-4 text-[26px] font-bold">{ROOM_LABEL[room]} · {dbWord(rooms[room])}</p>
          <p className="num text-[22px] text-sub">{FLOOR_HOURS[hourIdx]}시 · {floor}F {line}호</p>
        </div>
        <div className="flex flex-col gap-6">
          <div className="glass rounded-[36px] border border-white/15 p-6">
            <p className="text-[24px] font-bold text-sub">시간대별 데시벨 <span className="text-[20px] font-medium">(기준 {THRESHOLD}dB)</span></p>
            <div className="relative mt-3 flex h-[150px] items-end gap-4">
              <span className="absolute left-0 right-0 border-t-2 border-dashed border-white/25" style={{ bottom: `${((THRESHOLD - 25) / 40) * 100}%` }} />
              {hours.map((v, i) => (
                <button key={i} onClick={() => setHourIdx(i)} className="relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="num text-[22px] font-bold" style={{ color: dbColor(v) }}>{v}</span>
                  <span className="w-full rounded-[10px]" style={{ height: `${((v - 25) / 40) * 100}%`, background: dbColor(v), opacity: i === hourIdx ? 1 : 0.45 }} />
                </button>
              ))}
            </div>
            <div className="mt-1 flex gap-4">{FLOOR_HOURS.map((h) => <span key={h} className="num flex-1 text-center text-[20px] text-sub">{h}시</span>)}</div>
          </div>
          {post && (
            <div className="glass-lav rounded-[36px] border border-white/15 p-6">
              <p className="flex items-center gap-2 text-[22px] font-bold text-lavender"><MessageCircleQuestion size={26} /> 사이포스트 · {post.where}</p>
              <p className="mt-1 text-[30px] font-bold leading-tight">{post.at}쯤 {post.sound}, 같은 시간에 들으셨나요?</p>
              {done ? <div className="mt-3"><SaiPostResult post={post} size={22} /></div> : (
                <div className="mt-3 flex gap-3">
                  {([['heard', '저도 들었어요'], ['me', '이때는 저예요'], ['unsure', '잘 모르겠어요']] as const).map(([k, l], i) => (
                    <button key={k} onClick={() => answer(post.id, '702', k)} className={`flex-1 rounded-full py-3 text-[24px] font-bold ${i === 0 ? 'bg-sage text-sage-dark' : 'glass'}`}>{l}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
