import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, ChevronLeft, ClipboardList, Ear, Home as HomeIcon, MessageCircleQuestion, Radio, Sparkles, WashingMachine } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { DeviceFrame } from '../components/DeviceFrame';
import { StepTracker } from '../components/StepTracker';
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
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>((['home', 'complaint', 'post', 'log'] as const).find((x) => x === params.get('tab')) ?? 'home');
  const toast = useToast();
  const complaints = useSai((s) => s.complaints);
  // 받는 쪽(위층)은 '전달' 이후의 민원만 본다. 보낸 세대는 알 수 없음
  const mine = unit === '702' ? complaints.find((c) => c.fromUnit === unit && c.building === '7동') : undefined;
  const incoming = complaints.find((c) => c.toUnit === unit && ['delivered', 'replied', 'escalate', 'closed'].includes(c.step));
  const badge = unit === '802' ? (incoming && incoming.step === 'delivered' ? 1 : 0) : mine && mine.step === 'replied' && !mine.acknowledged ? 1 : 0;
  useBackHandler(tab !== 'home', () => setTab('home'));
  const [hourIdx, setHourIdx] = useState(3);
  const data = unitRooms(unit);
  const loud = ROOMS.reduce((a, b) => (data[a][hourIdx] >= data[b][hourIdx] ? a : b));
  const [room, setRoom] = useState<Room>(loud);

  const NAV: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'home', label: '홈', icon: <HomeIcon size={28} /> },
    { id: 'complaint', label: unit === '802' ? '받은 내용' : '민원', icon: <ClipboardList size={28} /> },
    { id: 'post', label: '사이포스트', icon: <MessageCircleQuestion size={28} /> },
    { id: 'log', label: '기록', icon: <Radio size={28} /> },
  ];

  return (
    <div className="relative h-full overflow-hidden bg-[#080a12] text-white">
      {/* 흐린 배경: 우리 집 렌더를 크게 깔아 유리 뒤에 색이 비치게 */}
      <motion.img src={UNIT_SRC} alt="" aria-hidden initial={{ scale: 2.2, rotate: -5 }} animate={{ scale: 2.6, rotate: 0 }} transition={{ duration: 1.6, ease: 'easeOut' }}
        className="pointer-events-none absolute left-1/2 top-[10%] w-[1100px] -translate-x-1/2 opacity-70 blur-[44px] saturate-150" />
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
          <div className="flex items-center gap-3"><motion.button whileTap={{ scale: 0.9 }} data-sfx="back" onClick={() => setTab('home')} aria-label="홈 탭으로" className="glass flex h-[56px] w-[56px] items-center justify-center rounded-full border border-white/20"><ChevronLeft size={30} /></motion.button><p className="text-[28px] font-bold">{{ complaint: unit === '802' ? '받은 내용 · 배려 답장' : '층간소음 민원', post: '사이포스트', log: '우리 집 기록', home: '' }[tab]}</p></div>
        )}
        <div className="glass flex items-center gap-4 rounded-full border border-white/20 px-6 py-2.5">
          <span className="text-[18px] text-white/70">우리 집 {unit}호 · {UNIT_INFO[unit].role}</span>
          <span className="text-[18px] text-white/60">12월 3일 수</span>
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
            {tab === 'complaint' && (unit === '702' && mine ? <ComplaintDown c={mine} toast={toast.show} /> : unit === '802' ? <ComplaintUp c={incoming} toast={toast.show} /> : <NoComplaint />)}
            {tab === 'post' && <PostTab unit={unit} toast={toast.show} />}
            {tab === 'log' && <LogTab unit={unit} />}
          </motion.main>
        </AnimatePresence>
      </motion.section>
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
