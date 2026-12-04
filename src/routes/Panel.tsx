import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown, ArrowLeft, ArrowUp, Building2, Check, ChevronRight, CreditCard, Ear, HeartHandshake, Map, MessageCircleQuestion,
  Moon, Phone, QrCode, Search, Wifi,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { DeviceFrame } from '../components/DeviceFrame';
import { ChoiceChips } from '../components/ChoiceChips';
import { Toast, useToast } from '../components/Toast';
import { composeMessage, composeTimeRange, DIRECTIONS, SOUNDS, TIME_SLOTS } from '../lib/composeMessage';
import type { Direction, SoundType, TimeSlot } from '../lib/types';
import { useComplaint, useSai } from '../store/useSaiStore';
import { FLOOR_DB, FLOOR_HOURS } from '../store/mock';
import { dbColor } from '../lib/db';
import { Apartment, type View } from '../three/Apartment';
import { stepIndex } from '../components/StepTracker';

type Screen = 'home' | 'report' | 'done' | 'status' | 'map' | 'post' | 'care' | 'counsel';
const ME = '702'; // RFID 카드로 인증된 세대 (시연)

export default function Panel() {
  return (
    <DeviceFrame width={448} height={668} kind="panel" label="1F 엘리베이터 홀 패널">
      <PanelScreen />
    </DeviceFrame>
  );
}

export function PanelScreen() {
  const [tab, setTab] = useState<'elevator' | 'noise'>('noise');
  const [screen, setScreen] = useState<Screen>('home');
  const toast = useToast();
  return (
    <div className="stage-dark flex h-full flex-col text-white">
      <header className="flex items-center justify-between px-6 pt-3 text-[17px]">
        <span className="num text-sub">12:00 · 7동 1층</span>
        <span className="flex items-center gap-2 font-bold text-sage"><span className="h-2.5 w-2.5 rounded-full bg-sage" />ONLINE</span>
      </header>
      <div className="mx-6 mt-2 grid grid-cols-2 rounded-full border border-line bg-card p-1 text-[18px] font-bold" role="tablist">
        {(['elevator', 'noise'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setScreen('home'); }}
            className={`rounded-full py-1.5 transition-colors duration-150 ${tab === t ? 'bg-white text-screen' : 'text-sub'}`}>
            {t === 'elevator' ? '엘리베이터' : '층간소음'}
          </button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1">
        <Toast msg={toast.msg} size={18} />
        <AnimatePresence mode="wait">
          <motion.div key={tab + screen} className="absolute inset-0 flex flex-col px-6 pb-4 pt-3"
            initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.16 }}>
            {tab === 'elevator' ? <Elevator /> : (
              <>
                {screen === 'home' && <Home go={setScreen} />}
                {screen === 'report' && <Report go={setScreen} />}
                {screen === 'done' && <Done go={setScreen} />}
                {screen === 'status' && <Status go={setScreen} />}
                {screen === 'map' && <SoundMap go={setScreen} />}
                {screen === 'post' && <Post go={setScreen} toast={toast.show} />}
                {screen === 'care' && <Care go={setScreen} toast={toast.show} />}
                {screen === 'counsel' && <Counsel go={setScreen} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

type Go = (s: Screen) => void;

function Back({ go, title, to = 'home' }: { go: Go; title: string; to?: Screen }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <button onClick={() => go(to)} aria-label="뒤로" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full bg-card"><ArrowLeft size={22} /></button>
      <h2 className="text-[26px] font-bold">{title}</h2>
    </div>
  );
}

function AuthChip() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-mid bg-sage/15 px-3 py-1 text-[15px] font-bold text-sage">
      <CreditCard size={16} /> {ME}호 인증됨
    </span>
  );
}

/* ① 홈 */
function Home({ go }: { go: Go }) {
  const posts = useSai((s) => s.saiPosts);
  const loudFloors = Object.values(FLOOR_DB).filter((v) => v[3] > 45).length;
  return (
    <>
      <p className="text-[17px] font-bold text-sage">사이</p>
      <h1 className="text-[40px] font-bold leading-[1.15]">층간소음<br />신고 · 조회</h1>
      <p className="mt-1 text-[17px] text-sub">얼굴 보지 않고, 익명으로 전해요</p>

      <button onClick={() => go('report')} className="mt-3 flex items-center justify-between rounded-[24px] bg-sage px-6 py-3.5 text-left text-sage-dark">
        <span>
          <span className="block text-[28px] font-bold">소음 신고하기</span>
          <span className="block text-[17px] font-medium">언제 · 어떤 소리만 골라요</span>
        </span>
        <ChevronRight size={36} />
      </button>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <Tile icon={<Search size={22} />} label="처리 현황 조회" onClick={() => go('status')} />
        <Tile icon={<Phone size={22} />} label="상담 기관 안내" onClick={() => go('counsel')} />
      </div>

      <p className="mt-3 text-[15px] font-bold text-sub">우리 동 이야기 · 세대는 표시하지 않아요</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <MiniTile onClick={() => go('map')} icon={<Map size={20} />} title="소리 지도" sub={`오늘 밤 ${loudFloors}개 층 높음`} accent="#FF8A3D">
          <div className="mt-1 flex h-[22px] items-end gap-[2px]">{FLOOR_HOURS.map((_, i) => <span key={i} className="flex-1 rounded-sm" style={{ height: `${FLOOR_DB[8][i] - 28}px`, background: dbColor(FLOOR_DB[8][i]) }} />)}</div>
        </MiniTile>
        <MiniTile onClick={() => go('post')} icon={<MessageCircleQuestion size={20} />} title="사이포스트" sub={`같은 소리 ${posts.length}건`} accent="#C9B8F5" />
        <MiniTile onClick={() => go('care')} icon={<Moon size={20} />} title="배려시간" sub="밤 10~11시" accent="#8FC7B1" />
      </div>

      <div className="mt-auto space-y-0.5 border-t border-line pt-2 text-[15px] text-sub">
        <p className="flex items-center gap-2"><Building2 size={16} /> 진행 상황은 우리 집 인터폰으로 알려 드려요</p>
        <p className="flex items-center gap-2"><QrCode size={16} /> 접수번호는 QR · RFID로 받아요</p>
      </div>
    </>
  );
}

function Tile({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5 rounded-[20px] border border-line bg-card px-4 py-3 text-left text-[20px] font-bold">
      <span className="text-sage">{icon}</span>{label}
    </button>
  );
}

function MiniTile({ icon, title, sub, accent, onClick, children }: { icon: ReactNode; title: string; sub: string; accent: string; onClick: () => void; children?: ReactNode }) {
  return (
    <button onClick={onClick} className="flex flex-col rounded-[18px] border border-line bg-card p-3 text-left">
      <span style={{ color: accent }}>{icon}</span>
      <span className="mt-1.5 text-[17px] font-bold">{title}</span>
      <span className="text-[14px] leading-tight text-sub">{sub}</span>
      {children}
    </button>
  );
}

/* ② 신고하기 */
function Report({ go }: { go: Go }) {
  const [slot, setSlot] = useState<TimeSlot>('night');
  const [sound, setSound] = useState<SoundType>('footstep');
  const [dir, setDir] = useState<Direction>('up');
  const submit = useSai((s) => s.submitComplaint);
  const msg = composeMessage(slot, sound);
  return (
    <>
      <div className="flex items-center justify-between">
        <Back go={go} title="소음 신고하기" />
        <AuthChip />
      </div>
      <Group label="언제 들렸나요?">
        <ChoiceChips label="언제 들렸나요?" size={20} value={slot} onChange={setSlot}
          options={(Object.keys(TIME_SLOTS) as TimeSlot[]).map((k) => ({ value: k, label: TIME_SLOTS[k].label, sub: TIME_SLOTS[k].hours }))} />
      </Group>
      <Group label="어떤 소리인가요?">
        <ChoiceChips label="어떤 소리인가요?" size={18} value={sound} onChange={setSound}
          options={(Object.keys(SOUNDS) as SoundType[]).map((k) => ({ value: k, label: SOUNDS[k].label }))} />
      </Group>
      <Group label="어느 쪽인가요?">
        <ChoiceChips label="어느 쪽인가요?" size={20} value={dir} onChange={setDir}
          options={(Object.keys(DIRECTIONS) as Direction[]).map((k) => ({ value: k, label: DIRECTIONS[k] }))} />
      </Group>
      <div className="mt-3 rounded-[20px] border border-[#3d3a35] bg-card-alt p-4">
        <p className="text-[15px] font-bold text-peach">이렇게 전해져요</p>
        <p className="mt-1 text-[17px] leading-snug">{msg}</p>
      </div>
      <button
        onClick={() => { submit({ direction: dir, timeSlot: slot, timeRange: composeTimeRange(slot), soundType: sound, message: msg }, ME); go('done'); }}
        className="mt-auto rounded-full bg-orange py-4 text-[26px] font-bold text-screen"
      >
        익명으로 접수하기
      </button>
    </>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-2">
      <p className="mb-1.5 text-[17px] font-bold text-sub">{label}</p>
      {children}
    </div>
  );
}

/* ③ 접수 완료 */
function Done({ go }: { go: Go }) {
  const [left, setLeft] = useState(10);
  useEffect(() => {
    const t = window.setInterval(() => setLeft((l) => l - 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => { if (left <= 0) go('home'); }, [left, go]);
  return (
    <div className="flex h-full flex-col items-center text-center">
      <span className="mt-4 flex h-20 w-20 items-center justify-center rounded-full bg-sage text-sage-dark"><Check size={44} strokeWidth={3} /></span>
      <h2 className="mt-4 text-[40px] font-bold">접수됐어요</h2>
      <p className="num mt-1 text-[48px] font-bold text-sage">A-1203-07</p>
      <p className="mt-2 text-[20px]">진행 상황은 <b>{ME}호 인터폰</b>으로<br />알려 드려요</p>
      <div className="mt-5 flex items-center gap-4 rounded-[20px] border border-line bg-card p-4">
        <FakeQR />
        <p className="text-left text-[17px]">QR로 사이 앱에서<br />이어 보기</p>
      </div>
      <button onClick={() => go('home')} className="mt-auto w-full rounded-full border border-line bg-card py-3.5 text-[20px] font-bold">
        처음으로 <span className="num text-sub">· {left}초</span>
      </button>
    </div>
  );
}

function FakeQR() {
  const cells = Array.from({ length: 81 }, (_, i) => ((i * 7 + (i % 5) * 3) % 4 === 0) || [0, 1, 2, 9, 18, 19, 20, 6, 7, 8, 17, 26, 25, 24, 54, 55, 56, 63, 72, 73, 74].includes(i));
  return (
    <div className="grid h-[88px] w-[88px] grid-cols-9 gap-[1px] rounded-[8px] bg-white p-[6px]" aria-hidden>
      {cells.map((on, i) => <span key={i} className={on ? 'bg-well' : ''} />)}
    </div>
  );
}

/* ④ 처리 현황 조회 — 단계만, 내용은 숨김 */
function Status({ go }: { go: Go }) {
  const c = useComplaint();
  const [found, setFound] = useState(false);
  const labels = ['접수됨', '관리사무소 확인', '위층에 전달됨', '답변 도착'];
  const cur = c ? stepIndex(c.step) : -1;
  const done = c && (c.step === 'replied' || c.step === 'closed');
  return (
    <>
      <Back go={go} title="처리 현황 조회" />
      {!found ? (
        <div className="flex flex-1 flex-col">
          <p className="text-[20px]">접수번호를 입력하거나<br />RFID 카드를 대 주세요</p>
          <button onClick={() => setFound(true)} className="mt-5 flex flex-col items-center gap-3 rounded-[24px] border-2 border-dashed border-sage-mid bg-sage/10 py-10 text-sage">
            <CreditCard size={52} />
            <span className="text-[22px] font-bold">여기에 카드를 대 주세요</span>
            <span className="text-[15px] text-sub">시연: 눌러서 인증</span>
          </button>
          <button onClick={() => setFound(true)} className="mt-3 rounded-[20px] border border-line bg-card py-4 text-[20px]">
            접수번호 입력 <span className="num font-bold text-sage">A-1203-07</span>
          </button>
        </div>
      ) : !c ? (
        <p className="text-[20px] text-sub">접수 내역을 찾지 못했어요. 접수번호를 다시 확인해 주세요.</p>
      ) : (
        <div className="flex flex-1 flex-col">
          <p className="num text-[22px] font-bold text-sage">{c.id}</p>
          <ul className="mt-3 space-y-2.5">
            {labels.map((l, i) => {
              const ok = i < cur || (done && i <= cur);
              const now = i === cur && !done;
              return (
                <li key={l} className={`flex items-center justify-between rounded-[18px] border px-4 py-3.5 text-[22px] font-bold ${now ? 'border-orange text-orange' : ok ? 'border-line bg-card' : 'border-line text-[#5c6068]'}`}>
                  {l}
                  {ok ? <Check className="text-sage" size={26} strokeWidth={3} /> : now ? <span className="text-[15px]">진행 중</span> : null}
                </li>
              );
            })}
          </ul>
          {c.step === 'escalate' && <p className="mt-3 text-[17px] text-peach">답이 없어 다음 단계를 안내했어요 · 상담 기관 안내를 눌러 보세요</p>}
          <p className="mt-auto rounded-[16px] bg-card p-3 text-[17px] text-sub">자세한 내용은 우리 집 인터폰에서만 보여요</p>
        </div>
      )}
    </>
  );
}

/* 우리 동 소리 지도 — 층 평균 dB (세대 비공개) */
function SoundMap({ go }: { go: Go }) {
  const [hourIdx, setHourIdx] = useState(3);
  const [view, setView] = useState<View>({ floor: null, line: null });
  const floor = view.floor ?? 8;
  const setFloor = (f: number | ((p: number) => number)) =>
    setView({ floor: typeof f === 'function' ? f(floor) : f, line: null });
  const db = FLOOR_DB[floor][hourIdx];
  return (
    <>
      <Back go={go} title="우리 동 소리 지도" />
      <p className="-mt-1 text-[15px] text-sub">층을 누르면 날아가 확대돼요 · 층 평균만, 세대는 표시하지 않아요</p>
      <div className="relative mt-2 h-[300px] overflow-hidden rounded-[22px] border border-line bg-well">
        <Apartment hourIdx={hourIdx} view={view} onView={setView} />
        <div className="pointer-events-none absolute bottom-2 left-3 flex gap-3 text-[14px]">
          {[['#8FC7B1', '조용'], ['#F7B98F', '조금'], ['#FF8A3D', '크게']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="시간">
        {FLOOR_HOURS.map((h, i) => (
          <button key={h} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)}
            className={`num rounded-[12px] py-2 text-[17px] font-bold ${i === hourIdx ? 'bg-white text-screen' : 'bg-card text-sub'}`}>{h}시</button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-[20px] border border-line bg-card p-4">
        <div className="flex items-center gap-2">
          <button aria-label="아래층" onClick={() => setFloor((f) => Math.max(2, f - 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-well"><ArrowDown size={20} /></button>
          <span className="num w-[56px] text-center text-[30px] font-bold">{floor}F</span>
          <button aria-label="위층" onClick={() => setFloor((f) => Math.min(12, f + 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-well"><ArrowUp size={20} /></button>
        </div>
        <div className="text-right">
          <p className="num text-[30px] font-bold" style={{ color: dbColor(db) }}>{db}<span className="text-[17px]"> dB</span></p>
          <p className="text-[15px] text-sub">{FLOOR_HOURS[hourIdx]}시 층 평균</p>
        </div>
      </div>
      <p className="mt-auto text-[15px] text-sub">소리는 저장하지 않고, 크기(dB)만 층 단위로 모아요</p>
    </>
  );
}

/* 사이포스트 — 같은 소리 확인 (공용) */
function Post({ go, toast }: { go: Go; toast: (m: string) => void }) {
  const posts = useSai((s) => s.saiPosts);
  const answer = useSai((s) => s.answerPost);
  const ask = useSai((s) => s.askPost);
  const [asking, setAsking] = useState(false);
  const [at, setAt] = useState('21:40');
  const [snd, setSnd] = useState('쿵 소리');
  return (
    <>
      <div className="flex items-center justify-between"><Back go={go} title="사이포스트" /><AuthChip /></div>
      <p className="-mt-1 text-[15px] text-sub">같은 라인 이웃에게만 익명으로 물어봐요</p>
      {asking ? (
        <div className="mt-3 flex flex-1 flex-col">
          <Group label="언제쯤이었나요?">
            <ChoiceChips label="시간" size={18} value={at} onChange={setAt} options={['20:10', '21:40', '22:30', '23:50'].map((v) => ({ value: v, label: v }))} />
          </Group>
          <Group label="어떤 소리였나요?">
            <ChoiceChips label="소리" size={17} value={snd} onChange={setSnd} options={['쿵 소리', '끄는 소리', '울리는 소리'].map((v) => ({ value: v, label: v }))} />
          </Group>
          <div className="mt-3 rounded-[20px] border border-[#3d3a35] bg-card-alt p-4 text-[18px]">
            <p className="text-[15px] font-bold text-lavender">이웃에게 이렇게 보여요</p>
            <p className="mt-1">{at}쯤 {snd}, 같은 시간에 들으셨나요?</p>
          </div>
          <button onClick={() => { ask(snd, at, ME); setAsking(false); toast('이웃에게 물어봤어요'); }} className="mt-auto rounded-full bg-sage py-4 text-[24px] font-bold text-sage-dark">익명으로 물어보기</button>
        </div>
      ) : (
        <>
          <div className="no-scrollbar mt-3 flex-1 space-y-2.5 overflow-y-auto">
            {posts.map((p) => {
              const answered = p.answeredBy.includes(ME);
              const total = p.responses.heard + p.responses.me + p.responses.unsure;
              return (
                <article key={p.id} className="rounded-[20px] border border-line bg-card p-4">
                  <p className="text-[14px] text-sub">{p.where}</p>
                  <p className="text-[20px] font-bold leading-snug"><span className="num text-lavender">{p.at}</span>쯤 {p.sound}, 같은 시간에 들으셨나요?</p>
                  {answered ? (
                    <p className="mt-2 text-[16px] text-sage">응답했어요 · 함께 확인 <b className="num">{total}</b>세대 (저도 들었어요 {p.responses.heard})</p>
                  ) : (
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[15px] font-bold">
                      <button onClick={() => { answer(p.id, ME, 'heard'); toast('응답이 익명으로 전해졌어요'); }} className="rounded-full bg-sage py-2.5 text-sage-dark">저도 들었어요</button>
                      <button onClick={() => { answer(p.id, ME, 'me'); toast('알려 주셔서 고마워요'); }} className="rounded-full border border-line bg-well py-2.5">이때는 저예요</button>
                      <button onClick={() => { answer(p.id, ME, 'unsure'); toast('응답했어요'); }} className="rounded-full border border-line bg-well py-2.5">잘 모르겠어요</button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <button onClick={() => setAsking(true)} className="mt-3 flex items-center justify-center gap-2 rounded-full border border-lavender py-3.5 text-[20px] font-bold text-lavender">
            <Ear size={22} /> 나도 물어보기
          </button>
        </>
      )}
    </>
  );
}

/* 우리 동 배려시간 */
function Care({ go, toast }: { go: Go; toast: (m: string) => void }) {
  const care = useSai((s) => s.careTimes);
  const join = useSai((s) => s.joinCareTime);
  const max = Math.max(...care.map((c) => c.count));
  return (
    <>
      <div className="flex items-center justify-between"><Back go={go} title="우리 동 배려시간" /><AuthChip /></div>
      <p className="-mt-1 text-[15px] text-sub">필요한 조용한 시간을 모아 함께 지켜요 · 신청 세대 비공개</p>
      <ul className="mt-3 space-y-2.5">
        {care.map((c) => {
          const joined = c.joinedBy.includes(ME);
          return (
            <li key={c.id} className="rounded-[20px] border border-line bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[22px] font-bold">{c.label}</p>
                  <p className="text-[15px] text-sub">{c.purpose} 모임 · <span className="num">{c.range}</span></p>
                </div>
                <button disabled={joined} onClick={() => { join(c.id, ME); toast('배려시간에 함께했어요'); }}
                  className={`rounded-full px-4 py-2.5 text-[17px] font-bold ${joined ? 'bg-well text-sage' : 'bg-sage text-sage-dark'}`}>
                  {joined ? '함께하는 중' : '나도 필요해요'}
                </button>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-well"><span className="block h-full rounded-full bg-sage" style={{ width: `${(c.count / max) * 100}%` }} /></div>
                <span className="num text-[16px] font-bold text-sage">{c.count}세대</span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto rounded-[16px] bg-card p-3 text-[16px] text-sub"><HeartHandshake className="mr-1 inline" size={18} /> 겹치는 시간은 관리사무소가 ‘공동 배려 시간’으로 안내해요</p>
    </>
  );
}

/* ⑤ 상담 기관 안내 */
export const COUNSEL = [
  { name: '관리사무소 · 층간소음관리위원회', desc: '단지 안에서 먼저 조정을 도와요' },
  { name: '이웃사이센터 · 무료 상담', desc: '전문 상담과 현장 진단을 신청할 수 있어요' },
  { name: '공동주택 분쟁조정위원회', desc: '대화로 풀리지 않을 때 조정을 맡겨요' },
];
function Counsel({ go }: { go: Go }) {
  return (
    <>
      <Back go={go} title="상담 기관 안내" />
      <ul className="space-y-2.5">
        {COUNSEL.map((c, i) => (
          <li key={c.name} className="flex items-start gap-3 rounded-[20px] border border-line bg-card p-4">
            <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage/15 text-[18px] font-bold text-sage">{i + 1}</span>
            <span><b className="block text-[20px]">{c.name}</b><span className="text-[16px] text-sub">{c.desc}</span></span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-4 rounded-[20px] border border-line bg-card p-4">
        <FakeQR />
        <p className="text-[18px]">QR로 사이 앱에서<br />이어 보기</p>
      </div>
    </>
  );
}

/* 엘리베이터 탭 (기존 기능 자리) */
function Elevator() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
      <div className="flex items-center gap-3"><Wifi className="text-sub" size={18} /><span className="text-[17px] text-sub">1호기 · 운행 중</span></div>
      <p className="num text-[120px] font-bold leading-none">12<ArrowDown className="inline text-sage" size={72} /></p>
      <div className="flex gap-4">
        <button aria-label="올라가기" className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-line bg-card"><ArrowUp size={44} /></button>
        <button aria-label="내려가기" className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-sage bg-sage/15 text-sage"><ArrowDown size={44} /></button>
      </div>
      <p className="text-[17px] text-sub">층간소음 신고는 오른쪽 탭에서 할 수 있어요</p>
    </div>
  );
}
