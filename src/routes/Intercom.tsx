import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, ChevronLeft, ClipboardList, Ear, EyeOff, Home as HomeIcon, Lock, MessageCircleQuestion, MousePointerClick, Radio, Sparkles, WashingMachine } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { UpstairsPad } from '../components/UpstairsPad';
import { DeviceFrame } from '../components/DeviceFrame';
import { Icon3D, ReportFlow } from '../components/ReportFlow';
import { Megaphone } from 'lucide-react';
import { stepIndex } from '../components/StepTracker';
import { DayDbChart } from '../components/DayDbChart';
import { DiscomfortChart } from '../components/DiscomfortChart';
import { SaiPostResult } from '../components/SaiPostCard';
import { Toast, useToast } from '../components/Toast';
import { UNIT_SRC } from '../components/UnitStage';
import { SaiMark } from '../components/SaiLogo';
import { useBackHandler } from '../lib/nav';
import { GlassIntercomHome, rise, spring } from '../components/GlassIntercomHome';
import { ROOMS, unitRooms } from '../lib/unitData';
import { DAY_DB, ROOM_LABEL, UNIT_INFO, type Room } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor } from '../lib/db';
import type { Complaint, ReplyType, Step } from '../lib/types';
import { COUNSEL } from '../lib/counsel';
import { SOUNDS } from '../lib/composeMessage';
import { TextComposer } from '../components/TextComposer';

const REPLY_SUGGEST = ['불편을 드려 정말 죄송해요', '몰랐어요, 앞으로 더 조심할게요', '아이가 뛰지 않게 매트를 깔았어요', '그 시간엔 저희 집이 아니었을 수도 있어요', '알려 주셔서 고마워요'];

type Tab = 'home' | 'complaint' | 'post' | 'log';
const TITLE: Record<Step, string> = {
  received: '민원이 접수됐어요',
  reviewed: '관리사무소가 확인했어요',
  delivered: '내 민원, 위층에 전해졌어요',
  replied: '위층에서 답장이 왔어요',
  closed: '민원이 마무리됐어요',
  escalate: '아직 답이 없어요 · 다음 단계를 안내해 드릴게요',
};

export default function Intercom() {
  // 기기는 우리 집(702) 인터폰 — 802 주소는 영상 속 '윗집 거실 월패드'(신호 알림만) 화면이에요
  const { unit } = useParams();
  if (unit === '802') return (
    <DeviceFrame width={1304} height={947} kind="intercom" label="802호 월패드 · 윗집">
      <UpstairsPad />
    </DeviceFrame>
  );
  const u = '702';
  return (
    <DeviceFrame width={1304} height={947} kind="intercom" label={`${u}호 인터폰 · ${UNIT_INFO[u].role}`}>
      <IntercomScreen unit={u} />
    </DeviceFrame>
  );
}

function IntercomScreen({ unit }: { unit: string }) {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>((['home', 'complaint', 'post', 'log'] as const).find((x) => x === params.get('tab')) ?? 'home');
  const toast = useToast();
  const complaints = useSai((s) => s.complaints);
  // 받는 쪽(위층)은 '전달' 이후의 민원만 본다. 보낸 세대는 알 수 없음
  const mine = complaints.find((c) => c.fromUnit === unit && c.building === '7동');
  const incoming = complaints.find((c) => c.toUnit === unit && ['delivered', 'replied', 'escalate', 'closed'].includes(c.step));
  const gotNew = incoming?.step === 'delivered' ? 1 : 0;
  const sentNew = mine && mine.step === 'replied' && !mine.acknowledged ? 1 : 0;
  const badge = gotNew + sentNew;
  const [reporting, setReporting] = useState(params.get('report') === '1');
  useBackHandler(reporting, () => setReporting(false));
  const [view, setView] = useState<'sent' | 'got'>(params.get('view') === 'got' || (!params.get('view') && (gotNew || !mine)) ? 'got' : 'sent');
  useBackHandler(tab !== 'home', () => setTab('home'));
  const [hourIdx, setHourIdx] = useState(3);
  const data = unitRooms(unit);
  const loud = ROOMS.reduce((a, b) => (data[a][hourIdx] >= data[b][hourIdx] ? a : b));
  const [room, setRoom] = useState<Room>(loud);

  const NAV: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'home', label: '홈', icon: <HomeIcon size={28} /> },
    { id: 'complaint', label: '민원', icon: <ClipboardList size={28} /> },
    { id: 'post', label: '사이포스트', icon: <MessageCircleQuestion size={28} /> },
    { id: 'log', label: '기록', icon: <Radio size={28} /> },
  ];

  return (
    <div className="relative h-full overflow-hidden bg-[#080a12] text-white">
      {/* 흐린 배경: 우리 집 렌더를 크게 깔아 유리 뒤에 색이 비치게 */}
      <img src={UNIT_SRC} alt="" aria-hidden className="pointer-events-none absolute left-1/2 top-[10%] w-[1100px] -translate-x-1/2 scale-[2.6] opacity-70 blur-[44px] saturate-150" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080a12]/40 via-transparent to-[#080a12]/80" />

      {/* 왼쪽 아이콘 레일 */}
      <motion.nav {...rise(-2)} aria-label="인터폰 메뉴" className="glass absolute bottom-6 left-6 top-6 z-10 flex w-[112px] flex-col items-center gap-2 rounded-[44px] border border-white/20 py-5">
        <span className="mb-3"><SaiMark size={60} /></span>
        {NAV.map((n) => (
          <motion.button key={n.id} whileHover={{ scale: 1.07 }} whileTap={{ scale: 0.9 }} transition={spring} onClick={() => setTab(n.id)} aria-current={tab === n.id ? 'page' : undefined}
            className={`relative flex w-[92px] flex-col items-center gap-1 rounded-[28px] py-3 text-[16px] font-bold ${tab === n.id ? 'text-[#0E0F11]' : 'text-white/75'}`}>
            {tab === n.id && <motion.span layoutId="rail-pill" transition={spring} className="absolute inset-0 rounded-[28px] bg-white" />}
            <motion.span key={tab === n.id ? 'on' : 'off'} className="relative" initial={false} animate={tab === n.id ? { y: [0, -7, 0], rotate: [0, -8, 6, 0], scale: [1, 1.18, 1] } : { y: 0, rotate: 0, scale: 1 }} transition={{ duration: 0.55, ease: [0.34, 1.56, 0.64, 1] }}>{n.icon}</motion.span><span className="relative">{n.label}</span>
            {n.id === 'complaint' && badge > 0 && <span className="num absolute right-2 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-orange text-[15px] text-screen">{badge}</span>}
          </motion.button>
        ))}
        <span className="mt-auto text-center text-[15px] font-bold leading-tight text-white/60">7동<br /><span className="num text-[20px] text-white">{unit}</span></span>
      </motion.nav>

      {/* 상단: 방 알약 내비 + 시계 */}
      <header className="absolute left-[156px] right-7 top-6 z-10 flex h-[68px] items-center justify-between">
        {tab === 'home' ? (
          <motion.div {...rise(-3)} className="glass flex items-center gap-1 rounded-full border border-white/20 p-1.5" role="tablist" aria-label="방">
            {ROOMS.map((r) => {
              const v = data[r][hourIdx];
              return (
                <motion.button key={r} whileTap={{ scale: 0.94 }} role="tab" aria-selected={room === r} onClick={() => setRoom(r)}
                  className={`relative flex items-center gap-2 rounded-full px-5 py-2.5 text-[21px] font-bold ${room === r ? 'text-[#0E0F11]' : 'text-white/80'}`}>
                  {room === r && <motion.span layoutId="room-pill" transition={spring} className="absolute inset-0 rounded-full bg-white" />}
                  <span className="relative">{ROOM_LABEL[r]}</span><span className="num relative text-[18px]" style={{ color: dbColor(v) }}>{v}</span>
                </motion.button>
              );
            })}
          </motion.div>
        ) : (
          <div className="flex items-center gap-3"><motion.button whileTap={{ scale: 0.9 }} data-sfx="back" onClick={() => setTab('home')} aria-label="홈 탭으로" className="glass flex h-[56px] w-[56px] items-center justify-center rounded-full border border-white/20"><ChevronLeft size={30} /></motion.button><p className="whitespace-nowrap text-[28px] font-bold">{{ complaint: '민원', post: '사이포스트', log: '우리 집 기록', home: '' }[tab]}</p>
            {tab === 'complaint' && (
              <div className="glass ml-3 flex items-center gap-1 rounded-full border border-white/20 p-1.5" role="tablist" aria-label="민원 보기">
                {([['sent', '보낸 민원', sentNew], ['got', '받은 민원', gotNew]] as const).map(([k, l, n]) => (
                  <motion.button key={k} role="tab" aria-selected={view === k} whileTap={{ scale: 0.94 }} onClick={() => setView(k)}
                    className={`relative flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-[20px] font-bold ${view === k ? 'text-[#0E0F11]' : 'text-white/80'}`}>
                    {view === k && <motion.span layoutId="cview-pill" transition={spring} className="absolute inset-0 rounded-full bg-white" />}
                    <span className="relative">{l}</span>
                    {n > 0 && <span className="num relative flex h-6 w-6 items-center justify-center rounded-full bg-orange text-[14px] text-screen">{n}</span>}
                  </motion.button>
                ))}
              </div>
            )}
            {tab === 'complaint' && (
              <motion.button whileTap={{ scale: 0.94 }} onClick={() => setReporting(true)} className="ml-2 flex items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#F7A8E0] via-[#B99CF7] to-[#7AA7F7] px-5 py-2.5 text-[20px] font-bold text-[#0E0F11]"><Megaphone size={22} /> 신고하기</motion.button>
            )}</div>
        )}
        <div className="glass flex items-center gap-4 rounded-full border border-white/20 px-6 py-2.5">
          {tab === 'home' && <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C9B8F5]/15 px-3 py-1 text-[17px] font-bold text-[#C9B8F5]"><Lock size={17} /> 우리 집만</span>}
          <span className="whitespace-nowrap text-[18px] text-white/60">12월 3일 수</span>
          <span className="num text-[30px] font-bold leading-none">22:45</span>
        </div>
      </header>

      <Toast msg={toast.msg} />
      {/* 큰 유리 패널 */}
      <motion.section initial={{ opacity: 0, y: 40, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: 0.05 }}
        className="glass absolute bottom-6 left-[156px] right-7 top-[112px] overflow-hidden rounded-[48px] border border-white/25 p-5 [backdrop-filter:blur(40px)_saturate(180%)]">
        <AnimatePresence mode="wait">
          <motion.main key={tab} className={`absolute inset-0 ${tab === 'home' ? 'p-5' : 'p-7'}`}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
            {tab === 'home' && <GlassIntercomHome unit={unit} room={room} setRoom={setRoom} hourIdx={hourIdx} setHourIdx={setHourIdx} mine={mine} incoming={incoming} go={setTab} toast={toast.show} />}
            {tab === 'complaint' && (view === 'sent' ? (mine ? <ComplaintDown c={mine} toast={toast.show} /> : <NoComplaint onReport={() => setReporting(true)} />) : <ComplaintUp c={incoming} unit={unit} toast={toast.show} />)}
            {tab === 'post' && <PostTab unit={unit} toast={toast.show} />}
            {tab === 'log' && <LogTab unit={unit} />}
          </motion.main>
        </AnimatePresence>
        <AnimatePresence>
          {reporting && (
            <motion.div key="rf" className="absolute inset-0 z-40 overflow-hidden rounded-[48px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ScaledBox scale={0.66}>
                <ReportFlow me={unit} inIntercom onClose={() => { setReporting(false); setTab('complaint'); setView('sent'); }} />
              </ScaledBox>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </div>
  );
}

const STEP_ICON: Record<string, string> = { received: 'report', reviewed: 'status', delivered: 'post', replied: 'care', closed: 'done', escalate: 'counsel' };
const SLOT_ICON: Record<string, string> = { evening: 'evening', night: 'night', dawn: 'dawn' };
const DIR_ICON: Record<string, string> = { up: 'up', side: 'side', unknown: 'unknown' };
const SLOT_LABEL: Record<string, string> = { evening: '저녁', night: '밤', dawn: '새벽' };
const DIR_LABEL: Record<string, string> = { up: '위층', side: '옆집', unknown: '모름' };

/** 민원 단계를 3D 아이콘 길로 보여줘요: 지난 단계는 선명, 지금은 빛나고 통통, 남은 단계는 흐리게 */
function IconJourney({ c }: { c: Complaint }) {
  const steps = [['report', '접수', '12/3 21:42'], ['status', '확인', '관리사무소'], ['post', '전달', '위층 인터폰'], ['care', '답변', '배려 답장']] as const;
  const cur = stepIndex(c.step);
  const fin = c.step === 'replied' || c.step === 'closed';
  return (
    <div className="relative grid grid-cols-4">
      <div className="absolute left-[12.5%] right-[12.5%] top-[66px] h-[6px] rounded-full bg-white/10" />
      <motion.div className="absolute left-[12.5%] top-[66px] h-[6px] rounded-full bg-gradient-to-r from-[#FF8A3D] to-[#F7B98F]" initial={{ width: 0 }} animate={{ width: `${(Math.min(cur, 3) / 4) * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.3 }} />
      {steps.map(([ic, l, sub], i) => {
        const done = i < cur || (fin && i <= cur), now = i === cur && !fin;
        return (
          <div key={ic} className="relative flex flex-col items-center">
            <div className={`relative flex h-[132px] w-[132px] items-center justify-center rounded-full ${now ? 'bg-[#FF8A3D]/20 ring-4 ring-[#FF8A3D]/70' : done ? 'bg-white/10' : 'bg-white/[0.03]'}`}>
              {now && <motion.span className="absolute inset-0 rounded-full ring-4 ring-[#FF8A3D]/50" animate={{ scale: [1, 1.25], opacity: [0.8, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />}
              <div style={{ filter: done || now ? 'none' : 'grayscale(1) opacity(0.35)' }}><Icon3D name={ic} size={now ? 116 : 96} float={now} /></div>
            </div>
            <p className={`mt-3 text-[30px] font-bold ${now ? 'text-[#FF8A3D]' : done ? 'text-white' : 'text-white/35'}`}>{l}</p>
            <p className="text-[18px] text-white/45">{sub}</p>
          </div>
        );
      })}
    </div>
  );
}

function Card({ children, className = '', tone = 'base' }: { children: ReactNode; className?: string; tone?: 'base' | 'warm' | 'alert' }) {
  const tones = { base: 'bg-white/[0.07] border-white/15', warm: 'glass-warm border-white/15', alert: 'glass-alert border-orange/70' };
  return <section className={`rounded-[32px] border ${tones[tone]} ${className}`}>{children}</section>;
}

/* ---------------- (A) 702 아랫집 · 민원 진행 ---------------- */
function ComplaintDown({ c, toast }: { c: Complaint; toast: (m: string) => void }) {
  const ack = useSai((s) => s.acknowledge);
  const skip = useSai((s) => s.skip72h);
  const review = useSai((s) => s.review);
  const deliver = useSai((s) => s.deliver);
  const replyAs = useSai((s) => s.reply);
  return (
    <div className="flex h-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-6">
          <motion.div key={c.step} initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} className="-my-4 shrink-0">
            <Icon3D name={STEP_ICON[c.step]} size={150} float />
          </motion.div>
          <div className="min-w-0">
            <p className="text-[24px] font-bold text-sub">층간소음 민원 진행 · <span className="num">{c.id}</span></p>
            <h1 className={`mt-1 font-bold leading-tight ${c.step === 'escalate' ? 'text-[44px]' : 'text-[58px]'}`}>{TITLE[c.step]}</h1>
          </div>
        </div>
        <Card className="mt-6 px-6 py-6"><IconJourney c={c} /></Card>

        {c.step === 'replied' || c.step === 'closed' ? (
          <Card className="mt-5 flex items-center justify-between gap-6 p-7" tone="warm">
            <div>
              <p className="text-[22px] font-bold text-gold">배려 답장 · 위층</p>
              <p className="mt-2 text-[36px] font-bold leading-snug">“{c.reply?.text}”</p>
            </div>
            <button onClick={() => { ack(c.id); toast('확인했어요 · 위층에 고마움이 전해져요'); }} disabled={c.acknowledged}
              className={`shrink-0 rounded-full px-9 py-5 text-[30px] font-bold ${c.acknowledged ? 'border border-sage text-sage' : 'bg-sage text-sage-dark'}`}>
              {c.acknowledged ? '확인 완료' : '확인했어요'}
            </button>
          </Card>
        ) : c.step === 'escalate' ? (
          <Card className="mt-5 p-7" tone="alert">
            <p className="text-[24px] font-bold text-orange">72시간 동안 답이 없었어요 · 상담 · 조정으로 연결할 수 있어요</p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {COUNSEL.map((x) => <div key={x.name} className="rounded-[20px] bg-well p-4"><b className="block text-[21px] leading-snug">{x.name}</b><span className="text-[16px] text-sub">{x.desc}</span></div>)}
            </div>
          </Card>
        ) : (
          <Card className="mt-5 flex items-center justify-between gap-4 p-7">
            <p className="flex items-center gap-4 text-[30px]"><Icon3D name={c.step === 'delivered' ? 'post' : 'status'} size={72} float />{c.step === 'delivered' ? '위층의 답장을 기다리고 있어요' : '관리사무소가 살펴보고 있어요'}</p>
            {/* 시연용: 위층 기기 없이 다음 단계로 넘겨요 */}
            <div className="flex shrink-0 flex-col gap-2">
              {(c.step === 'received' || c.step === 'reviewed') && (
                <button onClick={() => { if (c.step === 'received') review(c.id, '802'); deliver(c.id); toast('관리사무소가 위층에 전했어요'); }} className="rounded-full border border-line px-6 py-3 text-[18px] text-sub">시연 · 관리사무소 전달</button>
              )}
              {c.step === 'delivered' && (<>
                <button onClick={() => { replyAs(c.id, 'careful'); toast('위층에서 답장이 왔어요'); }} className="rounded-full border border-line px-6 py-3 text-[18px] text-sub">시연 · 위층 답장 받기</button>
                <button onClick={() => skip(c.id)} className="rounded-full border border-line px-6 py-3 text-[18px] text-sub">시연 · 시간 건너뛰기 72h</button>
              </>)}
            </div>
          </Card>
        )}
        <p className="mt-auto flex items-center gap-2 text-[22px] text-sub"><EyeOff size={24} /> 익명</p>
      </div>
      <Card className="flex w-[330px] shrink-0 flex-col p-6">
        <p className="text-[20px] font-bold text-sub">보낸 내용</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[[SLOT_ICON[c.timeSlot], SLOT_LABEL[c.timeSlot]], [c.soundType, SOUNDS[c.soundType].label], [DIR_ICON[c.direction], DIR_LABEL[c.direction]]].map(([ic, l], i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }} className="flex flex-col items-center rounded-[22px] bg-white/[0.06] pb-3 pt-1">
              <Icon3D name={ic} size={86} />
              <span className="text-[19px] font-bold">{l}</span>
            </motion.div>
          ))}
        </div>
        <p className="num mt-4 text-[22px] font-bold text-orange">{c.timeRange}</p>
        <p className="mt-1 text-[18px] leading-relaxed text-white/75">{c.message}</p>
        <p className="mt-6 text-[20px] font-bold text-sub">지난 기록</p>
        <ul className="mt-2 space-y-2">
          {c.history.map((h) => (
            <li key={h.step} className="flex justify-between text-[18px]"><span>{{ received: '접수', reviewed: '확인', delivered: '전달', replied: '답변', closed: '종료', escalate: '다음 단계 안내' }[h.step]} · {h.by}</span><span className="num text-sub">{h.at}</span></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ---------------- (B)(C) 802 위층 · 받은 내용 · 배려 답장 ---------------- */
function ComplaintUp({ c, unit, toast }: { c?: Complaint; unit: string; toast: (m: string) => void }) {
  const day = DAY_DB[unit] ?? DAY_DB['802'];
  const [writing, setWriting] = useState(false);
  const reply = useSai((s) => s.reply);
  const weekly = useSai((s) => s.weeklyDiscomfort);
  const shift = useSai((s) => s.laundryShift);
  const setShift = useSai((s) => s.setLaundryShift);
  const send = (t: ReplyType, text?: string) => { if (c) { reply(c.id, t, text); toast('답장을 익명으로 보냈어요 · 고마워요'); } };
  return (
    <div className="flex h-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        {c ? (
          <>
            <h1 className="text-[40px] font-bold leading-tight">이웃이 불편했던 시간을 알려 왔어요</h1>
            <Card className="mt-4 flex items-center gap-6 px-6 py-4" tone="warm">
              <div className="flex shrink-0 -space-x-4"><Icon3D name={SLOT_ICON[c.timeSlot]} size={96} float /><Icon3D name={c.soundType} size={96} float delay={0.6} /></div>
              <div>
                <p className="num whitespace-nowrap text-[36px] font-bold text-orange">{c.timeRange}</p>
                <p className="mt-1 text-[28px]">{SOUNDS[c.soundType].label} 소리 · 관리사무소 확인됨</p>
              </div>
            </Card>
            <p className="mt-3 flex items-center gap-2 text-[22px] text-sub"><EyeOff size={24} /> 익명</p>
            <Card className="mt-4 flex items-center gap-6 px-7 py-4">
              <div className="shrink-0">
                <p className="text-[18px] font-bold text-sub">같은 시간, 우리 집 기록</p>
                <p className="mt-1 text-[26px] font-bold">거실 최고 <span className="num text-orange">{day[21]}dB</span></p>
              </div>
              <div className="flex h-[70px] flex-1 items-end gap-2">
                {[19, 20, 21, 22, 23].map((h) => (
                  <div key={h} className="flex flex-1 flex-col items-center gap-1">
                    <span className="w-full rounded-[6px]" style={{ height: (day[h] - 28) * 1.6, background: dbColor(day[h]) }} />
                    <span className="num text-[15px] text-sub">{h}시</span>
                  </div>
                ))}
              </div>
            </Card>
            {c.step === 'delivered' || c.step === 'escalate' ? (
              <div className="mt-auto">
                <p className="mb-3 flex items-center gap-2 text-[22px] font-bold text-sub">답장 <EyeOff size={22} /></p>
                <div className="grid grid-cols-4 gap-3">
                  {([['sorry', 'care', '죄송해요'], ['careful', 'done', '조심할게요'], ['notMe', 'unknown', '그 시간엔 없었어요']] as const).map(([t, ic, l], i) => (
                    <motion.button key={t} whileTap={{ scale: 0.94 }} data-sfx="send" onClick={() => send(t)}
                      className={`flex flex-col items-center gap-1 rounded-[28px] pb-3 pt-2 text-[22px] font-bold ${i === 0 ? 'shine bg-sage text-sage-dark' : 'border border-line bg-card'}`}><Icon3D name={ic} size={60} />{l}</motion.button>
                  ))}
                  <motion.button whileTap={{ scale: 0.94 }} onClick={() => setWriting(true)}
                    className="flex flex-col items-center gap-1 rounded-[28px] border-2 border-[#C9B8F5]/70 bg-[#C9B8F5]/10 pb-3 pt-2 text-[22px] font-bold text-[#E4DAFF]"><Icon3D name="post" size={60} />직접 쓰기</motion.button>
                </div>
              </div>
            ) : (
              <Card className="mt-auto flex items-center gap-4 p-7">
                <Sparkles className="text-sage" size={40} />
                <div><p className="text-[30px] font-bold text-sage">답장을 보냈어요</p><p className="text-[24px]">“{c.reply?.text}”</p></div>
              </Card>
            )}
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <BellRing size={64} className="text-sub" />
            <p className="mt-4 text-[40px] font-bold">받은 내용이 없어요</p>
            
          </div>
        )}
      </div>
      <Card className="flex w-[440px] shrink-0 flex-col p-7">
        <p className="text-[20px] font-bold text-sub">이번 주, 아랫집이 불편했던 시간</p>
        
        <div className="mt-4 flex-1"><DiscomfortChart data={weekly} height={380} /></div>
        <button role="switch" aria-checked={shift} onClick={() => { setShift(!shift); if (!shift) toast('세탁 · 청소 알림을 옮겼어요'); }}
          className="mt-5 flex items-center justify-between gap-4 rounded-[22px] bg-well p-5 text-left">
          <span className="flex items-center gap-3 text-[22px] font-bold"><WashingMachine size={30} className="shrink-0 text-sage" />세탁 · 청소 알림을 이 시간 밖으로 옮기기</span>
          <span className={`flex h-[40px] w-[72px] shrink-0 items-center rounded-full p-1 transition-colors ${shift ? 'bg-sage' : 'bg-[#3a3d44]'}`}>
            <span className={`h-8 w-8 rounded-full bg-white transition-transform duration-150 ${shift ? 'translate-x-8' : ''}`} />
          </span>
        </button>
      </Card>
      <AnimatePresence>
        {writing && <TextComposer compact closing='' title='아랫집에 답장 쓰기' placeholder='마음을 편하게 써 주세요. 부드러운 말로 다듬어 익명으로 전해요' suggestions={REPLY_SUGGEST}
          onClose={() => setWriting(false)} onDone={(t) => { send('custom', t); setWriting(false); }} />}
      </AnimatePresence>
    </div>
  );
}

function NoComplaint({ onReport }: { onReport: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <ClipboardList size={64} className="text-sub" />
      <p className="mt-4 text-[40px] font-bold">진행 중인 민원이 없어요</p>
      <p className="mt-2 text-[24px] text-sub">누구 소리인지 모를 땐, 사이포스트로 먼저 이웃에게 물어봐요</p>
      <motion.button whileTap={{ scale: 0.94 }} onClick={onReport} className="shine mt-8 flex items-center gap-3 rounded-full bg-gradient-to-r from-[#F7A8E0] via-[#B99CF7] to-[#7AA7F7] px-10 py-5 text-[30px] font-bold text-[#0E0F11]"><Icon3D name="report" size={64} /> 소음 신고하기</motion.button>
    </div>
  );
}

/* ---------------- (D) 사이포스트 ---------------- */
function PostTab({ unit, toast }: { unit: string; toast: (m: string) => void }) {
  const posts = useSai((s) => s.saiPosts);
  const answer = useSai((s) => s.answerPost);
  const [i, setI] = useState(0);
  const post = posts[Math.min(i, posts.length - 1)];
  const answered = post.answeredBy.includes(unit);
  const pick = (k: 'heard' | 'me' | 'unsure') => { answer(post.id, unit, k); toast('응답이 익명으로 전해졌어요'); };
  return (
    <div className="flex h-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="flex items-center gap-2 text-[24px] font-bold text-lavender"><Ear size={28} /> 사이포스트 · 같은 소리 확인</p>
        <h1 className="mt-2 text-[56px] font-bold leading-tight"><span className="num">{post.at}</span>쯤 {post.sound},<br />같은 시간에 들으셨나요?</h1>
        <p className="mt-3 flex items-center gap-2 text-[24px] text-sub"><EyeOff size={26} /> 같은 라인 · 익명</p>
        {!answered ? (
          <div className="mt-8 grid grid-cols-3 gap-4">
            <button onClick={() => pick('heard')} className="rounded-[28px] bg-sage py-8 text-[32px] font-bold text-sage-dark">저도 들었어요</button>
            <button onClick={() => pick('me')} className="rounded-[28px] border border-line bg-card py-8 text-[32px] font-bold">이때는 저예요</button>
            <button onClick={() => pick('unsure')} className="rounded-[28px] border border-line bg-card py-8 text-[32px] font-bold">잘 모르겠어요</button>
          </div>
        ) : <p className="mt-8 text-[30px] font-bold text-sage">응답했어요 · 고마워요</p>}
        <Card className="mt-auto p-7" tone="warm">
          <p className="text-[22px] font-bold text-peach">함께 확인한 기록 · <span className="num">{post.at}</span> · {post.sound}</p>
          <p className="mt-2 text-[30px] font-bold">
            <span className="num">{post.responses.heard}</span>세대 ‘저도 들었어요’ · <span className="num">{post.responses.me}</span>세대 ‘이때는 저예요’
          </p>
          <div className="mt-4"><SaiPostResult post={post} size={20} /></div>
        </Card>
      </div>
      <Card className="flex w-[330px] shrink-0 flex-col p-6">
        <p className="text-[20px] font-bold text-sub">우리 라인 질문</p>
        <ul className="mt-3 space-y-3">
          {posts.map((p, k) => (
            <li key={p.id}>
              <button onClick={() => setI(k)} className={`w-full rounded-[20px] border p-4 text-left ${post.id === p.id ? 'border-lavender/60 glass glass-lav' : 'border-line bg-well'}`}>
                <p className="text-[22px] font-bold"><span className="num">{p.at}</span> · {p.sound}</p>
                <p className="text-[16px] text-sub">{p.answeredBy.includes(unit) ? '응답함' : '응답 기다리는 중'} · 함께 확인 <span className="num">{p.responses.heard + p.responses.me + p.responses.unsure}</span>세대</p>
              </button>
            </li>
          ))}
        </ul>
        
      </Card>
    </div>
  );
}

/* ---------------- 기록: 24시간 dB ---------------- */
function LogTab({ unit }: { unit: string }) {
  const data = DAY_DB[unit];
  const [h, setH] = useState(21);
  const avg = Math.round(data.reduce((a, b) => a + b, 0) / data.length);
  const peak = Math.max(...data);
  const events = unit === '802'
    ? [['21:14', '거실 · 쿵쿵 소리', 58], ['20:32', '아이방 · 물건 떨어짐', 53], ['07:40', '주방 · 의자 끄는 소리', 44]]
    : [['21:40', '위쪽 · 쿵 소리', 47], ['22:05', '위쪽 · 발걸음', 44], ['08:10', '옆쪽 · 문 닫힘', 37]];
  return (
    <div className="flex h-full flex-col gap-5">
      <div className="grid grid-cols-4 gap-4">
        {[['평균', `${avg}`, '#fff'], ['최고', `${peak}`, '#FF8A3D'], ['선택한 시간', `${data[h]}`, dbColor(data[h])], [unit === '802' ? '기준 넘은 시간' : '소리 방향', unit === '802' ? '4시간' : unit === '702' ? '위쪽 72%' : '위쪽 54%', '#F7B98F']].map(([l, v, col]) => (
          <Card key={l} className="p-5"><p className="text-[18px] font-bold text-sub">{l}</p><p className="num mt-1 text-[44px] font-bold" style={{ color: col }}>{v}{/^\d+$/.test(v) && <span className="text-[22px]"> dB</span>}</p></Card>
        ))}
      </div>
      <Card className="flex-1 p-7">
        <div className="flex items-baseline justify-between">
          <p className="text-[26px] font-bold">오늘, 시간대별 소리 크기</p>
          <p className="flex items-center gap-1.5 text-[18px] text-sub"><MousePointerClick size={20} /> 막대</p>
        </div>
        <div className="mt-6"><DayDbChart data={data} height={300} highlight={h} onPick={setH} fontSize={20} /></div>
      </Card>
      <Card className="p-6">
        <p className="text-[20px] font-bold text-sub">최근 큰 소리</p>
        <ul className="mt-2 grid grid-cols-3 gap-4">
          {events.map(([t, l, v]) => (
            <li key={String(t)} className="flex items-center justify-between rounded-[18px] bg-well px-5 py-3 text-[22px]">
              <span><span className="num text-sub">{t}</span> {l}</span><b className="num" style={{ color: dbColor(Number(v)) }}>{v}dB</b>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** 세로 키오스크용 화면을 가로 인터폰 유리 패널 안에 맞춰 줄여서 보여 줘요 */
function ScaledBox({ scale, children }: { scale: number; children: ReactNode }) {
  return (
    <div className="absolute left-0 top-0 origin-top-left bg-[#07080d]" style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})` }}>
      {children}
    </div>
  );
}
