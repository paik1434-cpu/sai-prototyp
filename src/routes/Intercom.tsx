import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, ChevronRight, ClipboardList, Ear, Home as HomeIcon, MessageCircleQuestion, Moon, Radio, Sparkles, WashingMachine } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { DeviceFrame } from '../components/DeviceFrame';
import { StepTracker } from '../components/StepTracker';
import { DbGauge } from '../components/DbGauge';
import { DayDbChart } from '../components/DayDbChart';
import { DiscomfortChart } from '../components/DiscomfortChart';
import { SaiPostResult } from '../components/SaiPostCard';
import { Toast, useToast } from '../components/Toast';
import { UnitStage } from '../components/UnitStage';
import { FacadeStage } from '../components/FacadeStage';
import { unitRooms } from '../lib/unitData';
import { DAY_DB, FLOOR_HOURS, ROOM_LABEL, UNIT_INFO, type Room } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { dbColor } from '../lib/db';
import type { Complaint, ReplyType, Step } from '../lib/types';
import { COUNSEL } from './Panel';
import { SOUNDS } from '../lib/composeMessage';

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
  const { unit = '702' } = useParams();
  const u = UNIT_INFO[unit] ? unit : '702';
  return (
    <DeviceFrame width={1304} height={947} kind="intercom" label={`${u}호 인터폰 · ${UNIT_INFO[u].role}`}>
      <IntercomScreen unit={u} />
    </DeviceFrame>
  );
}

function IntercomScreen({ unit }: { unit: string }) {
  const [tab, setTab] = useState<Tab>(unit === '703' ? 'post' : 'home');
  const toast = useToast();
  const complaints = useSai((s) => s.complaints);
  // 받는 쪽(위층)은 '전달' 이후의 민원만 본다. 보낸 세대는 알 수 없음
  const mine = unit === '702' ? complaints.find((c) => c.fromUnit === unit && c.building === '7동') : undefined;
  const incoming = complaints.find((c) => c.toUnit === unit && ['delivered', 'replied', 'escalate', 'closed'].includes(c.step));
  const allSignals = useSai((s) => s.signals);
  const signals = allSignals.filter((x) => x.to === unit && !x.seen);
  const badge = unit === '802' ? (incoming && incoming.step === 'delivered' ? 1 : 0) : mine && mine.step === 'replied' && !mine.acknowledged ? 1 : 0;

  const NAV: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'home', label: '홈', icon: <HomeIcon size={34} /> },
    { id: 'complaint', label: '민원', icon: <ClipboardList size={34} /> },
    { id: 'post', label: '사이포스트', icon: <MessageCircleQuestion size={34} /> },
    { id: 'log', label: '기록', icon: <Radio size={34} /> },
  ];

  return (
    <div className="stage-dark flex h-full text-white">
      <nav className="flex w-[132px] shrink-0 flex-col items-center gap-3 border-r border-line glass-rail py-7" aria-label="인터폰 메뉴">
        <span className="brand-grad mb-5 flex h-14 w-14 items-center justify-center rounded-[18px] text-[22px] font-bold text-screen">사이</span>
        {NAV.map((n) => (
          <button key={n.id} onClick={() => setTab(n.id)} aria-current={tab === n.id ? 'page' : undefined}
            className={`relative flex w-[104px] flex-col items-center gap-1.5 rounded-[22px] py-3.5 text-[18px] font-bold transition-colors duration-150 ${tab === n.id ? 'bg-sage text-sage-dark' : 'text-sub hover:bg-card'}`}>
            {n.icon}{n.label}
            {n.id === 'complaint' && badge > 0 && <span className="num absolute right-4 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-orange text-[15px] text-screen">{badge}</span>}
          </button>
        ))}
        <span className="mt-auto rounded-full border border-line px-3 py-1.5 text-[15px] text-sub">7동 {unit}</span>
      </nav>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-10 pb-2 pt-7">
          <p className="text-[30px] font-bold text-sage">사이 · 우리 집 {unit}호 <span className="ml-2 text-[20px] font-medium text-sub">{UNIT_INFO[unit].persona}</span></p>
          <p className="flex items-baseline gap-3"><span className="text-[20px] text-sub">12월 3일 수요일</span><span className="num text-[38px] font-bold">22:45</span></p>
        </header>
        {signals.length > 0 && tab === 'home' && <SignalBanner unit={unit} text={signals[0].text} at={signals[0].at} />}
        <Toast msg={toast.msg} />
        <div className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.main key={tab} className="absolute inset-0 px-10 pb-8 pt-3"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {tab === 'home' && <HomeTab unit={unit} mine={mine} incoming={incoming} go={setTab} toast={toast.show} />}
              {tab === 'complaint' && (unit === '702' && mine ? <ComplaintDown c={mine} toast={toast.show} /> : unit === '802' ? <ComplaintUp c={incoming} toast={toast.show} /> : <NoComplaint />)}
              {tab === 'post' && <PostTab unit={unit} toast={toast.show} />}
              {tab === 'log' && <LogTab unit={unit} />}
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Card({ children, className = '', tone = 'base' }: { children: ReactNode; className?: string; tone?: 'base' | 'warm' | 'alert' }) {
  const tones = { base: 'glass border-line', warm: 'glass glass-warm border-line', alert: 'glass glass-alert border-orange/70' };
  return <section className={`rounded-[28px] border ${tones[tone]} ${className}`}>{children}</section>;
}

function SignalBanner({ unit, text, at }: { unit: string; text: string; at: string }) {
  const seen = useSai((s) => s.markSignalsSeen);
  return (
    <div className="mx-10 mt-1 flex items-center justify-between rounded-[22px] border border-lavender/60 glass glass-lav px-6 py-3">
      <p className="flex items-center gap-3 text-[24px]"><Moon className="text-lavender" size={28} /> 아랫집이 <b className="text-lavender">‘{text}’</b> 신호를 보냈어요 <span className="num text-[18px] text-sub">{at}</span></p>
      <button onClick={() => seen(unit)} className="rounded-full bg-lavender px-6 py-2.5 text-[22px] font-bold text-screen">확인했어요</button>
    </div>
  );
}

/* ---------------- 홈: 우리 집 소리 지도 (3D) ---------------- */
function HomeTab({ unit, mine, incoming, go, toast }: { unit: string; mine?: Complaint; incoming?: Complaint; go: (t: Tab) => void; toast: (m: string) => void }) {
  const [hourIdx, setHourIdx] = useState(3);
  const data = unitRooms(unit);
  const rooms = Object.keys(data) as Room[];
  const dbs = Object.fromEntries(rooms.map((r) => [r, data[r][hourIdx]])) as Record<Room, number>;
  const loudest = rooms.reduce((a, b) => (dbs[a] >= dbs[b] ? a : b));
  const [room, setRoom] = useState<Room>(loudest);
  const [scene, setScene] = useState<'building' | 'home'>('home');
  const [picked, setPicked] = useState<string | null>(null);
  const mode = unit === '802' ? 'upstairs' : unit === '702' ? 'downstairs' : 'neighbor';
  return (
    <div className="flex h-full gap-6">
      <Card className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-start justify-between px-8 pt-6">
          <div>
            <p className="text-[20px] font-bold text-sub">{mode === 'upstairs' ? '우리 집에서 난 소리' : '우리 집에 들린 소리'}</p>
            <h1 className="text-[40px] font-bold leading-tight">
              {ROOM_LABEL[room]} <span className="num" style={{ color: dbColor(dbs[room]) }}>{dbs[room]}dB</span>
              <span className="ml-3 text-[24px] font-medium text-sub">{FLOOR_HOURS[hourIdx]}시 최고</span>
            </h1>
          </div>
          <div className="flex rounded-full border border-line bg-well p-1 text-[18px] font-bold" role="tablist">
            {([['building', '우리 동'], ['home', '우리 집']] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={scene === k} onClick={() => setScene(k)}
                className={`rounded-full px-5 py-1.5 ${scene === k ? 'bg-white text-screen' : 'text-sub'}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
          {scene === 'home'
            ? (
              <div className="flex h-full items-center px-4">
                <UnitStage unit={unit} hourIdx={hourIdx} room={room} onRoom={setRoom}
                  chip={mode === 'downstairs' ? '위쪽 72%' : mode === 'neighbor' ? '위쪽 54% · 옆쪽 31%' : undefined} />
              </div>
            )
            : (
              <>
                <div className="absolute inset-x-[22%] inset-y-0 overflow-hidden">
                  <FacadeStage hourIdx={hourIdx} selected={picked} onSelect={setPicked} mine={unit} zoom={6}
                    interactive={(u) => u === unit} onOpen={() => { setScene('home'); setPicked(null); }} />
                </div>
                <p className="pointer-events-none absolute left-6 top-1 max-w-[280px] text-[16px] text-sub">
                  보라색이 우리 집이에요. 누르면 줌인해요. 이웃 집은 층 평균 소리 크기만 보여요.
                </p>
              </>
            )}
        </div>
        <div className="flex items-center gap-2 border-t border-line px-6 py-4" role="radiogroup" aria-label="시간대">
          {FLOOR_HOURS.map((h, i) => (
            <button key={h} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)}
              className={`num flex-1 rounded-[16px] py-2.5 text-[22px] font-bold ${i === hourIdx ? 'bg-white text-screen' : 'bg-well text-sub'}`}>
              {h}시
            </button>
          ))}
        </div>
      </Card>

      <div className="flex w-[380px] shrink-0 flex-col gap-5">
        <Card className="flex flex-col items-center px-4 pb-3 pt-4">
          <DbGauge db={32} size={250} label="지금 우리 집" />
          <p className="-mt-1 text-center text-[16px] text-sub">소리는 저장하지 않고 크기(dB)만 기록해요</p>
        </Card>
        {unit === '702' && mine && <DownSummary c={mine} go={go} toast={toast} />}
        {unit === '802' && <UpSummary c={incoming} go={go} />}
        {unit === '703' && <NeighborSummary go={go} />}
      </div>
    </div>
  );
}

function DownSummary({ c, go, toast }: { c: Complaint; go: (t: Tab) => void; toast: (m: string) => void }) {
  const send = useSai((s) => s.sendSignal);
  return (
    <>
      <Card className="p-6" tone={c.step === 'replied' && !c.acknowledged ? 'alert' : 'base'}>
        <button onClick={() => go('complaint')} className="w-full text-left">
          <p className="flex items-center justify-between text-[18px] font-bold text-sub">층간소음 민원 진행 <ChevronRight size={24} /></p>
          <p className="mt-1 text-[28px] font-bold leading-tight">{TITLE[c.step]}</p>
          <div className="mt-4"><StepTracker complaint={c} size="sm" /></div>
        </button>
      </Card>
      <Card className="flex flex-1 flex-col p-6" tone="warm">
        <p className="text-[18px] font-bold text-lavender">배려 신호 · 배려등</p>
        <p className="mt-1 text-[24px] font-bold leading-snug">지금 위층에 ‘잠시 조용히’를 부드럽게 알려요</p>
        <button onClick={() => toast(send('702', '잠시 조용히 부탁해요') ? '신호를 보냈어요 · 익명으로 전해져요' : '위층이 확인하면 다시 보낼 수 있어요')}
          className="mt-auto rounded-full bg-lavender py-4 text-[24px] font-bold text-screen">신호 보내기</button>
      </Card>
    </>
  );
}

function UpSummary({ c, go }: { c?: Complaint; go: (t: Tab) => void }) {
  const waiting = c && c.step === 'delivered';
  return (
    <>
      <Card className="p-6" tone={waiting ? 'alert' : 'base'}>
        <button onClick={() => go('complaint')} className="w-full text-left">
          <p className="flex items-center justify-between text-[18px] font-bold text-sub">받은 내용 <ChevronRight size={24} /></p>
          {c ? (
            <>
              <p className="mt-1 text-[26px] font-bold leading-tight">{waiting ? '아랫집에서 불편했던 시간을 알려 왔어요' : '배려 답장을 보냈어요'}</p>
              <p className="num mt-2 text-[24px] font-bold text-orange">{c.timeRange}</p>
            </>
          ) : <p className="mt-1 text-[24px] font-bold">받은 내용이 없어요</p>}
        </button>
      </Card>
      <Card className="flex flex-1 flex-col p-6">
        <p className="text-[18px] font-bold text-sub">오늘의 기록</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[['34', '평균 dB', '#fff'], ['58', '최고 · 21시', '#FF8A3D'], ['2', '큰 소리', '#F7B98F']].map(([v, l, col]) => (
            <div key={l} className="rounded-[18px] bg-well py-3"><p className="num text-[34px] font-bold" style={{ color: col }}>{v}</p><p className="text-[15px] text-sub">{l}</p></div>
          ))}
        </div>
        <p className="mt-auto text-[18px] text-sub">21시 거실에서 쿵쿵 소리가 컸어요</p>
      </Card>
    </>
  );
}

function NeighborSummary({ go }: { go: (t: Tab) => void }) {
  const post = useSai((s) => s.saiPosts[0]);
  return (
    <Card className="flex flex-1 flex-col p-6" tone="warm">
      <p className="text-[18px] font-bold text-lavender">사이포스트 · 같은 소리 확인</p>
      <p className="mt-2 text-[28px] font-bold leading-snug"><span className="num">{post.at}</span>쯤 {post.sound}, 같은 시간에 들으셨나요?</p>
      <div className="mt-4"><SaiPostResult post={post} size={17} /></div>
      <button onClick={() => go('post')} className="mt-auto rounded-full bg-sage py-4 text-[24px] font-bold text-sage-dark">응답하러 가기</button>
    </Card>
  );
}

/* ---------------- (A) 702 아랫집 · 민원 진행 ---------------- */
function ComplaintDown({ c, toast }: { c: Complaint; toast: (m: string) => void }) {
  const ack = useSai((s) => s.acknowledge);
  const skip = useSai((s) => s.skip72h);
  return (
    <div className="flex h-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[24px] font-bold text-sub">층간소음 민원 진행 · <span className="num">{c.id}</span></p>
        <h1 className={`mt-1 font-bold leading-tight ${c.step === 'escalate' ? 'text-[48px]' : 'text-[64px]'}`}>{TITLE[c.step]}</h1>
        <Card className="mt-6 px-8 py-8"><StepTracker complaint={c} size="lg" /></Card>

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
          <Card className="mt-5 flex items-center justify-between p-7">
            <p className="text-[30px]">{c.step === 'delivered' ? '위층의 답장을 기다리고 있어요' : '관리사무소가 내용을 살펴보고 있어요'}</p>
            {c.step === 'delivered' && (
              <button onClick={() => skip(c.id)} className="rounded-full border border-line px-6 py-3 text-[18px] text-sub">시연 · 시간 건너뛰기 72h</button>
            )}
          </Card>
        )}
        <p className="mt-auto text-[22px] text-sub">보낸 세대는 위층에 표시되지 않아요</p>
      </div>
      <Card className="flex w-[330px] shrink-0 flex-col p-6">
        <p className="text-[20px] font-bold text-sub">보낸 내용</p>
        <p className="num mt-2 text-[26px] font-bold text-orange">{c.timeRange}</p>
        <p className="mt-3 text-[22px] leading-relaxed">{c.message}</p>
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
function ComplaintUp({ c, toast }: { c?: Complaint; toast: (m: string) => void }) {
  const reply = useSai((s) => s.reply);
  const weekly = useSai((s) => s.weeklyDiscomfort);
  const shift = useSai((s) => s.laundryShift);
  const setShift = useSai((s) => s.setLaundryShift);
  const send = (t: ReplyType) => { if (c) { reply(c.id, t); toast('답장을 보냈어요 · 고마워요'); } };
  return (
    <div className="flex h-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        {c ? (
          <>
            <h1 className="text-[48px] font-bold leading-tight">아랫집에서 불편했던 시간을<br />알려 왔어요</h1>
            <Card className="mt-5 p-7" tone="warm">
              <p className="num text-[42px] font-bold text-orange">{c.timeRange}</p>
              <p className="mt-1 text-[30px]">{SOUNDS[c.soundType].phrase} · 관리사무소 확인됨</p>
            </Card>
            <p className="mt-3 text-[22px] text-sub">보낸 세대는 표시되지 않아요. 답장도 익명으로 전해져요.</p>
            <Card className="mt-5 flex items-center gap-6 px-7 py-5">
              <div className="shrink-0">
                <p className="text-[18px] font-bold text-sub">같은 시간, 우리 집 기록</p>
                <p className="mt-1 text-[26px] font-bold">거실 최고 <span className="num text-orange">{DAY_DB['802'][21]}dB</span></p>
              </div>
              <div className="flex h-[70px] flex-1 items-end gap-2">
                {[19, 20, 21, 22, 23].map((h) => (
                  <div key={h} className="flex flex-1 flex-col items-center gap-1">
                    <span className="w-full rounded-[6px]" style={{ height: (DAY_DB['802'][h] - 28) * 1.6, background: dbColor(DAY_DB['802'][h]) }} />
                    <span className="num text-[15px] text-sub">{h}시</span>
                  </div>
                ))}
              </div>
            </Card>
            {c.step === 'delivered' || c.step === 'escalate' ? (
              <div className="mt-auto grid grid-cols-3 gap-4">
                <button onClick={() => send('careful')} className="rounded-[28px] bg-sage py-7 text-[32px] font-bold text-sage-dark">조심할게요</button>
                <button onClick={() => send('notMe')} className="rounded-[28px] border border-line bg-card py-7 text-[26px] font-bold">그 시간엔 집에 없었어요</button>
                <button onClick={() => send('askMore')} className="rounded-[28px] border border-line bg-card py-7 text-[26px] font-bold">다른 시간도 알려 주세요</button>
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
            <p className="mt-2 text-[24px] text-sub">관리사무소가 확인한 내용만 이곳에 도착해요</p>
          </div>
        )}
      </div>
      <Card className="flex w-[440px] shrink-0 flex-col p-7">
        <p className="text-[20px] font-bold text-sub">이번 주, 아랫집이 불편했던 시간</p>
        <p className="mt-1 text-[16px] text-sub">불편 응답 횟수예요 · 소리 크기가 아니에요</p>
        <div className="mt-4 flex-1"><DiscomfortChart data={weekly} height={380} /></div>
        <button role="switch" aria-checked={shift} onClick={() => { setShift(!shift); if (!shift) toast('세탁 · 청소 알림을 옮겼어요'); }}
          className="mt-5 flex items-center justify-between gap-4 rounded-[22px] bg-well p-5 text-left">
          <span className="flex items-center gap-3 text-[22px] font-bold"><WashingMachine size={30} className="shrink-0 text-sage" />세탁 · 청소 알림을 이 시간 밖으로 옮기기</span>
          <span className={`flex h-[40px] w-[72px] shrink-0 items-center rounded-full p-1 transition-colors ${shift ? 'bg-sage' : 'bg-[#3a3d44]'}`}>
            <span className={`h-8 w-8 rounded-full bg-white transition-transform duration-150 ${shift ? 'translate-x-8' : ''}`} />
          </span>
        </button>
      </Card>
    </div>
  );
}

function NoComplaint() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <ClipboardList size={64} className="text-sub" />
      <p className="mt-4 text-[40px] font-bold">진행 중인 민원이 없어요</p>
      <p className="mt-2 text-[24px] text-sub">누구 소리인지 모를 땐, 사이포스트로 먼저 이웃에게 물어봐요</p>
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
        <p className="mt-3 text-[24px] text-sub">같은 라인 이웃에게만 익명으로 물어봐요</p>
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
        <p className="mt-auto text-[16px] text-sub">새 질문은 1F 패널이나 사이 앱에서 할 수 있어요</p>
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
          <p className="text-[18px] text-sub">막대를 누르면 그 시간을 볼 수 있어요</p>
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
