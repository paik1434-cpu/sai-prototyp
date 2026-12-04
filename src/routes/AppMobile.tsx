import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ClipboardList, Ear, Home, Plus, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DeviceFrame } from '../components/DeviceFrame';
import { StepTracker } from '../components/StepTracker';
import { ChoiceChips } from '../components/ChoiceChips';
import { SaiPostResult } from '../components/SaiPostCard';
import { Toast, useToast } from '../components/Toast';
import { composeMessage, composeTimeRange, DIRECTIONS, SOUNDS, TIME_SLOTS } from '../lib/composeMessage';
import type { Direction, SoundType, Step, TimeSlot } from '../lib/types';
import { useComplaint, useSai } from '../store/useSaiStore';
import { COUNSEL } from '../lib/counsel';

type Tab = 'home' | 'report' | 'progress' | 'post';
const ME = '702';
const TITLE: Partial<Record<Step, string>> = {
  received: '민원이 접수됐어요', reviewed: '관리사무소가 확인했어요', delivered: '내 민원, 위층에 전해졌어요',
  replied: '위층에서 답장이 왔어요', closed: '민원이 마무리됐어요', escalate: '아직 답이 없어요 · 다음 단계를 안내해 드릴게요',
};
const PUSH: Partial<Record<Step, string>> = { delivered: '위층에 전달됐어요', replied: '위층에서 답장이 왔어요', escalate: '다음 단계를 안내해 드릴게요' };

export default function AppMobile() {
  return (
    <DeviceFrame width={390} height={844} kind="phone" label="사이 앱 · 702호">
      <AppScreen />
    </DeviceFrame>
  );
}

function AppScreen() {
  const [tab, setTab] = useState<Tab>('home');
  const c = useComplaint();
  const toast = useToast();
  const [push, setPush] = useState<string | null>(null);
  const prev = useRef(c?.step);
  useEffect(() => {
    if (c && prev.current !== c.step && PUSH[c.step]) {
      setPush(PUSH[c.step]!);
      const t = window.setTimeout(() => setPush(null), 4000);
      prev.current = c.step;
      return () => window.clearTimeout(t);
    }
    prev.current = c?.step;
  }, [c?.step, c]);

  return (
    <div className="stage-light flex h-full flex-col text-ink">
      <div className="flex items-center justify-between px-7 pt-4 text-[15px] font-bold"><span className="num">9:41</span><span>7동 702호</span></div>
      <AnimatePresence>
        {push && (
          <motion.button onClick={() => { setTab('progress'); setPush(null); }}
            initial={{ y: -80 }} animate={{ y: 0 }} exit={{ y: -80 }} transition={{ duration: 0.2 }}
            className="absolute inset-x-3 top-10 z-40 flex items-center gap-3 rounded-[22px] border border-beige glass-light p-4 text-left">
            <span className="brand-grad flex h-10 w-10 items-center justify-center rounded-[12px] text-[14px] font-bold">사이</span>
            <span><b className="block text-[16px]">사이 · 알림</b><span className="text-[15px]">{push}</span></span>
            <Bell size={18} className="ml-auto text-sage-mid" />
          </motion.button>
        )}
      </AnimatePresence>
      <Toast msg={toast.msg} size={16} theme="light" />
      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-4">
        {tab === 'home' && <HomeTab go={setTab} />}
        {tab === 'report' && <ReportTab done={() => { toast.show('접수됐어요 · A-1203-07'); setTab('progress'); }} />}
        {tab === 'progress' && <ProgressTab />}
        {tab === 'post' && <PostTab toast={toast.show} />}
      </main>
      <nav className="grid grid-cols-4 border-t border-beige glass-light pb-6 pt-2" aria-label="앱 메뉴">
        {([['home', '홈', Home], ['report', '신고', Plus], ['progress', '진행', ClipboardList], ['post', '사이포스트', Ear]] as const).map(([id, l, Icon]) => (
          <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
            className={`flex flex-col items-center gap-1 py-1 text-[14px] font-bold ${tab === id ? 'text-sage-dark' : 'text-[#a39b90]'}`}>
            <Icon size={24} />{l}
          </button>
        ))}
      </nav>
    </div>
  );
}

function HomeTab({ go }: { go: (t: Tab) => void }) {
  const c = useComplaint();
  return (
    <>
      <p className="text-[15px] font-bold text-sage-mid">사이</p>
      <h1 className="text-[28px] font-bold leading-tight">마주치지 않아도,<br />전해지고 보이게</h1>
      {c && (
        <button onClick={() => go('progress')} className="mt-5 w-full rounded-[24px] border border-beige glass-light p-5 text-left">
          <p className="text-[14px] font-bold text-[#8a8278]">진행 중인 민원 · <span className="num">{c.id}</span></p>
          <p className="mt-1 text-[20px] font-bold">{TITLE[c.step]}</p>
          <div className="mt-4"><StepTracker complaint={c} size="sm" theme="light" /></div>
        </button>
      )}
      <button onClick={() => go('report')} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-sage-dark py-4 text-[18px] font-bold text-white"><Plus size={20} /> 새 신고하기</button>
      <div className="mt-5 rounded-[24px] border border-beige glass-light p-5">
        <p className="text-[14px] font-bold text-[#8a8278]">오늘 우리 집 소리</p>
        <div className="mt-2 flex items-end justify-between">
          <p className="num text-[40px] font-bold leading-none">32<span className="text-[16px]"> dB</span></p>
          <p className="text-[15px] font-bold text-sage-mid">조용해요 · 기준 39dB</p>
        </div>
        <p className="mt-2 text-[14px] text-[#8a8278]">21시에 위쪽에서 47dB 소리가 들렸어요</p>
      </div>
      <Counsel />
    </>
  );
}

function Counsel() {
  return (
    <div className="mt-4 rounded-[24px] border border-beige glass-light p-5">
      <p className="text-[17px] font-bold">해결이 안 될 때 · 상담 · 조정으로 연결</p>
      <ul className="mt-3 space-y-2.5">
        {COUNSEL.map((x) => <li key={x.name}><b className="block text-[15px]">{x.name}</b><span className="text-[14px] text-[#8a8278]">{x.desc}</span></li>)}
      </ul>
    </div>
  );
}

function ReportTab({ done }: { done: () => void }) {
  const [slot, setSlot] = useState<TimeSlot>('night');
  const [sound, setSound] = useState<SoundType>('footstep');
  const [dir, setDir] = useState<Direction>('up');
  const submit = useSai((s) => s.submitComplaint);
  const msg = composeMessage(slot, sound);
  return (
    <>
      <h1 className="text-[26px] font-bold">소음 신고하기</h1>
      <p className="text-[15px] text-[#8a8278]">언제 · 어떤 소리만 골라요 · 익명으로 전해요</p>
      {[
        ['언제 들렸나요?', <ChoiceChips key="t" label="언제" theme="light" size={17} value={slot} onChange={setSlot} options={(Object.keys(TIME_SLOTS) as TimeSlot[]).map((k) => ({ value: k, label: TIME_SLOTS[k].label, sub: TIME_SLOTS[k].hours }))} />],
        ['어떤 소리인가요?', <ChoiceChips key="s" label="소리" theme="light" size={15} value={sound} onChange={setSound} options={(Object.keys(SOUNDS) as SoundType[]).map((k) => ({ value: k, label: SOUNDS[k].label }))} />],
        ['어느 쪽인가요?', <ChoiceChips key="d" label="방향" theme="light" size={17} value={dir} onChange={setDir} options={(Object.keys(DIRECTIONS) as Direction[]).map((k) => ({ value: k, label: DIRECTIONS[k] }))} />],
      ].map(([l, el]) => <div key={String(l)} className="mt-4"><p className="mb-2 text-[15px] font-bold text-[#6f685f]">{l}</p>{el}</div>)}
      <div className="mt-5 rounded-[20px] border border-beige glass-light p-4">
        <p className="text-[14px] font-bold text-orange">이렇게 전해져요</p>
        <p className="mt-1 text-[16px] leading-relaxed">{msg}</p>
      </div>
      <button onClick={() => { submit({ direction: dir, timeSlot: slot, timeRange: composeTimeRange(slot), soundType: sound, message: msg }, ME); done(); }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-orange py-4 text-[18px] font-bold text-white"><Send size={18} /> 익명으로 접수하기</button>
    </>
  );
}

function ProgressTab() {
  const c = useComplaint();
  const ack = useSai((s) => s.acknowledge);
  if (!c) return <p className="mt-10 text-center text-[17px] text-[#8a8278]">진행 중인 민원이 없어요</p>;
  return (
    <>
      <p className="text-[15px] font-bold text-[#8a8278]">층간소음 민원 진행 · <span className="num">{c.id}</span></p>
      <h1 className="mt-1 text-[28px] font-bold leading-tight">{TITLE[c.step]}</h1>
      <div className="mt-5 rounded-[24px] border border-beige glass-light px-3 py-5"><StepTracker complaint={c} size="md" theme="light" /></div>
      {c.reply && (
        <div className="mt-4 rounded-[24px] glass-ink p-5 text-white">
          <p className="text-[14px] font-bold text-peach">배려 답장 · 위층</p>
          <p className="mt-1 text-[20px] font-bold leading-snug">“{c.reply.text}”</p>
          <button onClick={() => ack(c.id)} disabled={c.acknowledged} className={`mt-4 w-full rounded-full py-3 text-[17px] font-bold ${c.acknowledged ? 'border border-sage text-sage' : 'bg-sage text-sage-dark'}`}>{c.acknowledged ? '확인 완료' : '확인했어요'}</button>
        </div>
      )}
      <div className="mt-4 rounded-[24px] border border-beige glass-light p-5">
        <p className="text-[14px] font-bold text-[#8a8278]">보낸 내용</p>
        <p className="mt-1 text-[16px] leading-relaxed">{c.message}</p>
      </div>
      <p className="mt-3 text-[14px] text-[#8a8278]">보낸 세대는 위층에 표시되지 않아요</p>
      {c.step === 'escalate' && <Counsel />}
    </>
  );
}

function PostTab({ toast }: { toast: (m: string) => void }) {
  const posts = useSai((s) => s.saiPosts);
  const answer = useSai((s) => s.answerPost);
  return (
    <>
      <h1 className="text-[26px] font-bold">사이포스트</h1>
      <p className="text-[15px] text-[#8a8278]">같은 라인 이웃에게만 익명으로 물어봐요</p>
      {posts.map((p) => (
        <article key={p.id} className="mt-4 rounded-[24px] border border-beige glass-light p-5">
          <p className="text-[18px] font-bold leading-snug"><span className="num">{p.at}</span>쯤 {p.sound}, 같은 시간에 들으셨나요?</p>
          {!p.answeredBy.includes(ME) && (
            <div className="mt-3 grid grid-cols-3 gap-1.5 text-[14px] font-bold">
              {([['heard', '저도 들었어요'], ['me', '이때는 저예요'], ['unsure', '잘 모르겠어요']] as const).map(([k, l], i) => (
                <button key={k} onClick={() => { answer(p.id, ME, k); toast('응답했어요'); }} className={`rounded-full py-2.5 ${i === 0 ? 'bg-sage-dark text-white' : 'border border-beige'}`}>{l}</button>
              ))}
            </div>
          )}
          <div className="mt-3"><SaiPostResult post={p} size={14} theme="light" /></div>
        </article>
      ))}
    </>
  );
}
