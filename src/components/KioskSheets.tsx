import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowUp, Check, EyeOff, Heart, Layers, Pencil, Plus, Users, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useSai } from '../store/useSaiStore';
import { FLOOR_DB, FLOOR_HOURS, THRESHOLD } from '../store/mock';
import { dbColor } from '../lib/db';
import { play } from '../lib/sfx';
import { COUNSEL } from '../lib/counsel';
import { icon3d } from './ReportFlow';
import { TextComposer } from './TextComposer';

export const CARE_SUGGEST = ['시험 기간이라 밤에 조용한 시간이 필요해요', '아기가 낮잠 자는 시간이에요', '교대 근무라 이 시간에 쉬어요', '어르신이 일찍 주무세요', '함께 지켜 주시면 고마워요'];
const CARE_SLOTS = [{ label: '밤 11시 이후', range: '23:00–24:00', icon: 'night' }, { label: '오후 1~3시', range: '13:00–15:00', icon: 'evening' }, { label: '아침 8시 전', range: '06:00–08:00', icon: 'dawn' }];

const ME = '702';
const spring = { type: 'spring', stiffness: 300, damping: 26 } as const;
const ease = [0.22, 1, 0.36, 1] as const;

function Ico({ n, size }: { n: string; size: number }) {
  return <img src={icon3d(n)} alt="" aria-hidden draggable={false} width={size} height={size} className="pointer-events-none select-none" />;
}

/** 키오스크 전용 시트 공통 틀: 큰 아이콘 머리 + 제목 + 한 줄 설명 */
function Frame({ icon, title, sub, onClose, onBack, children, toast }: {
  icon: string; title: string; sub: ReactNode; onClose: () => void; onBack?: () => void; children: ReactNode; toast: string | null;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
      className="absolute inset-0 z-40 flex flex-col bg-[#07080d] bg-[radial-gradient(80%_40%_at_50%_0%,#1d1a33,transparent)] px-10 pb-12 pt-10 text-white">
      <div className="flex items-center gap-5">
        <button data-sfx="back" onClick={onBack ?? onClose} aria-label="이전" className="glass flex h-[84px] w-[84px] items-center justify-center rounded-full border border-white/20"><ArrowLeft size={38} /></button>
        <div className="flex-1" />
        <button data-sfx="back" onClick={onClose} aria-label="닫기" className="glass flex h-[84px] w-[84px] items-center justify-center rounded-full border border-white/20"><X size={38} /></button>
      </div>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }} className="mt-6 flex items-center gap-7">
        <div className="flex h-[150px] w-[150px] shrink-0 items-center justify-center rounded-[44px] border border-white/15 bg-white/[0.06]"><Ico n={icon} size={112} /></div>
        <div>
          <h2 className="text-[64px] font-bold leading-tight">{title}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[26px] font-bold text-white/60">{sub}</div>
        </div>
      </motion.div>
      <div className="relative mt-10 flex min-h-0 flex-1 flex-col">{children}</div>
      <AnimatePresence>
        {toast && (
          <motion.div key={toast} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={spring}
            className="absolute inset-x-0 bottom-14 mx-auto flex w-fit items-center gap-4 rounded-full bg-white px-9 py-5 text-[32px] font-bold text-[#0E0F11] shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
            <Ico n="done" size={48} />{toast}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function useToast() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 2200); return () => clearTimeout(id); }, [t]);
  return [t, (m: string) => { play('send'); setT(m); }] as const;
}

const Pressable = motion.button;
const tap = { scale: 0.95 };

/* ───────── 사이포스트: 같은 라인 이웃에게 “같은 소리 들으셨나요?” ───────── */
const ANSWERS = [
  { k: 'heard', icon: 'report', label: '저도 들었어요', msg: '응답이 익명으로 전해졌어요' },
  { k: 'me', icon: 'care', label: '이때는 저예요', msg: '알려 주셔서 고마워요' },
  { k: 'unsure', icon: 'unknown', label: '잘 모르겠어요', msg: '응답했어요' },
] as const;
const ASK_TIMES = ['20:10', '21:40', '22:30', '23:50'];
const ASK_SOUNDS = [{ v: '쿵 소리', icon: 'footstep' }, { v: '끄는 소리', icon: 'furniture' }, { v: '울리는 소리', icon: 'music' }];

export function PostSheet({ onClose }: { onClose: () => void }) {
  const posts = useSai((s) => s.saiPosts);
  const answer = useSai((s) => s.answerPost);
  const ask = useSai((s) => s.askPost);
  const [asking, setAsking] = useState(false);
  const [at, setAt] = useState('21:40');
  const [snd, setSnd] = useState(ASK_SOUNDS[0].v);
  const [toast, show] = useToast();

  return (
    <Frame icon="post" title="사이포스트" sub={<><span className="flex items-center gap-2"><Users size={26} />같은 라인</span><span className="flex items-center gap-2"><EyeOff size={26} />익명</span></>} onClose={onClose} onBack={asking ? () => setAsking(false) : undefined} toast={toast}>
      <AnimatePresence mode="wait">
        {asking ? (
          <motion.div key="ask" className="flex flex-1 flex-col" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.3, ease }}>
            <p className="text-[36px] font-bold text-white/80">언제쯤이었나요?</p>
            <div className="mt-5 grid grid-cols-4 gap-4">
              {ASK_TIMES.map((t) => (
                <Pressable key={t} whileTap={tap} onClick={() => setAt(t)}
                  className={`num rounded-[32px] border py-8 text-[44px] font-bold transition-colors ${at === t ? 'border-white bg-white text-[#0E0F11]' : 'border-white/15 bg-white/[0.06]'}`}>{t}</Pressable>
              ))}
            </div>
            <p className="mt-10 text-[36px] font-bold text-white/80">어떤 소리였나요?</p>
            <div className="mt-5 grid grid-cols-3 gap-4">
              {ASK_SOUNDS.map((s) => (
                <Pressable key={s.v} whileTap={tap} onClick={() => setSnd(s.v)}
                  className={`flex flex-col items-center gap-4 rounded-[40px] border py-9 transition-colors ${snd === s.v ? 'border-white/70 bg-white/20' : 'border-white/15 bg-white/[0.06]'}`}>
                  <Ico n={s.icon} size={130} /><span className="text-[38px] font-bold">{s.v}</span>
                </Pressable>
              ))}
            </div>
            <div className="mt-10 rounded-[36px] border border-white/15 bg-white/[0.05] p-8">
              <p className="text-[26px] font-bold text-lavender">이웃에게 이렇게 보여요</p>
              <p className="mt-2 text-[40px] font-bold leading-snug">“<span className="num">{at}</span>쯤 {snd}, 같은 시간에 들으셨나요?”</p>
            </div>
            <Pressable whileTap={tap} onClick={() => { ask(snd, at, ME); setAsking(false); show('이웃에게 물어봤어요'); }}
              className="mt-auto rounded-full bg-[#C9B8F5] py-8 text-[44px] font-bold text-[#0E0F11]">익명으로 물어보기</Pressable>
          </motion.div>
        ) : (
          <motion.div key="list" className="flex min-h-0 flex-1 flex-col" initial={{ opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }} transition={{ duration: 0.3, ease }}>
            <div className="no-scrollbar min-h-0 flex-1 space-y-6 overflow-y-auto">
              {posts.map((p, i) => {
                const done = p.answeredBy.includes(ME);
                const total = p.responses.heard + p.responses.me + p.responses.unsure;
                return (
                  <motion.article key={p.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.4, ease }}
                    className="rounded-[44px] border border-white/15 bg-white/[0.06] p-8">
                    <div className="flex items-center gap-4 text-[26px] text-white/55"><span className="num font-bold text-white">{p.at}</span>{p.where}</div>
                    <p className="mt-4 text-[46px] font-bold leading-snug">{p.sound}, 같은 시간에 들으셨나요?</p>
                    {done ? (
                      <div className="mt-6 flex items-center gap-4 rounded-[28px] bg-[#8FC7B1]/15 px-6 py-5 text-[30px] font-bold text-[#8FC7B1]">
                        <Ico n="done" size={52} /> 응답했어요 · 함께 확인 <span className="num">{total}</span>세대
                      </div>
                    ) : (
                      <div className="mt-6 grid grid-cols-3 gap-4">
                        {ANSWERS.map((a) => (
                          <Pressable key={a.k} whileTap={tap} onClick={() => { answer(p.id, ME, a.k); show(a.msg); }}
                            className="flex flex-col items-center gap-3 rounded-[32px] border border-white/15 bg-white/[0.07] py-6 text-[30px] font-bold">
                            <Ico n={a.icon} size={84} />{a.label}
                          </Pressable>
                        ))}
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </div>
            <Pressable whileTap={tap} onClick={() => setAsking(true)}
              className="mt-8 flex items-center justify-center gap-4 rounded-full border-2 border-[#C9B8F5] py-7 text-[40px] font-bold text-[#C9B8F5]">
              <Ico n="post" size={60} /> 나도 물어보기
            </Pressable>
          </motion.div>
        )}
      </AnimatePresence>
    </Frame>
  );
}

/* ───────── 배려시간: 필요한 조용한 시간을 모아 함께 지켜요 ───────── */
const CARE_ICON: Record<string, string> = { 'C-1': 'night', 'C-2': 'evening', 'C-3': 'dawn' };

export function CareSheet({ onClose }: { onClose: () => void }) {
  const care = useSai((s) => s.careTimes);
  const join = useSai((s) => s.joinCareTime);
  const leave = useSai((s) => s.leaveCareTime);
  const max = Math.max(...care.map((c) => c.count));
  const [toast, show] = useToast();
  const propose = useSai((s) => s.proposeCareTime);
  const [pick, setPick] = useState<number | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [proposing, setProposing] = useState(location.hash.includes('write=1'));
  const [slot, setSlot] = useState(0);
  const [why, setWhy] = useState('');
  const [writing, setWriting] = useState(location.hash.includes('write=1'));
  // 홍보 영상 09 장면: 배려시간(독) → 시간 고르기 → 함께하기 → 확인 = 4번 눌러요
  return (
    <Frame icon="care" title="배려시간" sub={<><span className="flex items-center gap-2"><Users size={26} />우리 동</span><span className="flex items-center gap-2"><EyeOff size={26} />익명</span>
      <button onClick={() => setProposing((v) => !v)} aria-label="새 배려시간 제안" aria-expanded={proposing}
        className="group relative ml-auto flex h-[64px] w-[64px] items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-white focus-visible:ring-2 focus-visible:ring-white">
        <Plus size={34} className={`transition-transform ${proposing ? 'rotate-45' : ''}`} />
        <span role="tooltip" className="pointer-events-none absolute right-0 top-full mt-2 hidden whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-[22px] text-[#0E0F11] group-hover:block group-focus-visible:block">새 시간 제안</span>
      </button></>} onClose={onClose} toast={toast}>
      {proposing ? (
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }}
          className="rounded-[44px] border border-dashed border-[#C9B8F5]/50 bg-[#C9B8F5]/[0.06] p-8">
          <div className="grid grid-cols-3 gap-4">
            {CARE_SLOTS.map((c, i) => (
              <Pressable key={c.label} whileTap={tap} onClick={() => setSlot(i)}
                className={`flex flex-col items-center gap-3 rounded-[32px] border py-6 text-[30px] font-bold transition-colors ${slot === i ? 'border-white bg-white text-[#0E0F11]' : 'border-white/15 bg-white/[0.06]'}`}>
                <Ico n={c.icon} size={84} />{c.label}
              </Pressable>
            ))}
          </div>
          <p className="mt-7 text-[30px] font-bold text-white/80">무엇 때문에 조용한 시간이 필요한가요?</p>
          <Pressable whileTap={tap} onClick={() => setWriting(true)}
            className="mt-3 w-full truncate rounded-[28px] border border-white/20 bg-black/30 px-7 py-6 text-left text-[32px]">
            {why ? <span>{why}</span> : <span className="flex items-center gap-3 text-white/45"><Pencil size={30} /> 눌러서 이유 쓰기</span>}
          </Pressable>
          <Pressable whileTap={tap} onClick={() => { const c = CARE_SLOTS[slot]; propose(c.label, c.range, why || '함께 쉬는 시간', ME); setWhy(''); setProposing(false); show('제안했어요'); }}
            className="mt-5 w-full rounded-full bg-[#C9B8F5] py-6 text-[36px] font-bold text-[#0E0F11]">제안하기</Pressable>
        </motion.div>
      ) : (
        <>
          <div className="no-scrollbar grid min-h-0 shrink gap-5 overflow-y-auto" role="radiogroup" aria-label="배려시간">
            {care.map((c, i) => {
              const joined = c.joinedBy.includes(ME), on = pick === i;
              return (
                <Pressable key={c.id} data-guide="care-card" role="radio" aria-checked={on} whileTap={tap} data-sfx="select" onClick={() => setPick(i)}
                  initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.4, ease }}
                  className={`flex items-center gap-7 rounded-[40px] border-2 p-6 text-left transition-colors ${on ? 'border-white bg-white/15' : joined ? 'border-[#8FC7B1]/60 bg-[#8FC7B1]/10' : 'border-white/10 bg-white/[0.06]'}`}>
                  <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-[34px] bg-white/[0.07]"><Ico n={CARE_ICON[c.id] ?? 'night'} size={96} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[54px] font-bold leading-tight">{c.label}</p>
                    <p className="mt-1 truncate text-[26px] text-white/65">“{c.purpose}”</p>
                    <div className="mt-3 flex items-center gap-4">
                      <div className="h-4 flex-1 overflow-hidden rounded-full bg-white/10">
                        <motion.span className="block h-full origin-left rounded-full bg-[#8FC7B1]" initial={{ scaleX: 0 }} animate={{ scaleX: c.count / max }} transition={{ duration: 0.8, ease, delay: 0.2 + i * 0.08 }} />
                      </div>
                      <span className="num flex items-center gap-2 text-[32px] font-bold text-[#8FC7B1]"><Users size={30} />{c.count}</span>
                    </div>
                  </div>
                  <span className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full ${joined ? 'bg-[#8FC7B1] text-[#0E2A20]' : on ? 'bg-white text-[#0E0F11]' : 'border-2 border-white/25'}`}>{(joined || on) && <Check size={40} strokeWidth={3} />}</span>
                </Pressable>
              );
            })}
          </div>
          <Pressable whileTap={tap} data-sfx="open" onClick={() => { setProposing(true); setWriting(true); }}
            className="mb-6 mt-6 flex shrink-0 items-center gap-5 rounded-[36px] border-2 border-dashed border-[#C9B8F5]/50 bg-[#C9B8F5]/[0.06] px-8 py-6 text-left">
            <Pencil size={40} className="shrink-0 text-[#C9B8F5]" />
            <span className="min-w-0"><b className="block text-[32px]">필요한 시간이 따로 있나요?</b><span className="text-[26px] text-white/60">왜 조용히 해야 하는지 적고 제안해요</span></span>
          </Pressable>
          {pick !== null && care[pick].joinedBy.includes(ME) ? (
            <Pressable whileTap={tap} data-sfx="back" onClick={() => { leave(care[pick].id, ME); show('함께하기를 취소했어요'); }}
              className="mt-auto flex items-center justify-center gap-4 rounded-full border-2 border-white/30 py-8 text-[42px] font-bold text-white/85">
              <X size={44} /> {care[pick].label} 함께하기 취소
            </Pressable>
          ) : (
            <Pressable whileTap={tap} data-guide="join" data-sfx="send" disabled={pick === null}
              onClick={() => { if (pick === null) return; join(care[pick].id, ME); setDone(pick); }}
              className="mt-auto flex items-center justify-center gap-4 rounded-full bg-[#8FC7B1] py-8 text-[46px] font-bold text-[#0E2A20] disabled:opacity-35">
              {pick === null ? <><ArrowUp size={44} /> 시간을 골라요</> : <><Heart size={48} fill="currentColor" /> 함께하기</>}
            </Pressable>
          )}
        </>
      )}
      {/* 완료: 큰 체크 + 시간 + 함께하는 세대 → 확인을 누르면 정면 화면에서 창문마다 말풍선이 떠요 */}
      <AnimatePresence>
        {done !== null && (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-[44px] bg-[#07080d]/95">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}
              className="flex h-[220px] w-[220px] items-center justify-center rounded-full bg-[#8FC7B1] text-[#0E2A20]"><Check size={130} strokeWidth={3} /></motion.div>
            <p className="mt-10 flex items-center gap-4 text-[64px] font-bold"><Ico n={CARE_ICON[care[done].id] ?? 'night'} size={84} />{care[done].label}</p>
            <p className="num mt-4 flex items-center gap-3 text-[40px] font-bold text-[#8FC7B1]"><Users size={40} /> {care[done].count}</p>
            <Pressable whileTap={tap} data-guide="done-ok" data-sfx="back" onClick={onClose} className="mt-12 rounded-full bg-white px-20 py-7 text-[42px] font-bold text-[#0E0F11]">확인</Pressable>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {writing && <TextComposer title="무엇 때문에 조용한 시간이 필요한가요?" placeholder="예) 시험 기간이라 밤에는 조용히 해 주세요" suggestions={CARE_SUGGEST} gentle={false}
          onClose={() => setWriting(false)} onDone={(t) => { setWhy(t); setWriting(false); }} doneLabel="완료" />}
      </AnimatePresence>
    </Frame>
  );
}

/* ───────── 상담 안내: 단계별 도움 받을 곳 ───────── */
const COUNSEL_ICON = ['map', 'counsel', 'care'];
const COUNSEL_TAG = ['먼저', '그다음', '그래도 어려우면'];

export function CounselSheet({ onClose }: { onClose: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const [toast, show] = useToast();
  return (
    <Frame icon="counsel" title="상담 안내" sub={<><span className="flex items-center gap-2"><Layers size={26} />1 → 2 → 3 순서</span></>} onClose={onClose} toast={toast}>
      <div className="relative space-y-6 pl-[92px]">
        <div className="absolute bottom-16 left-[38px] top-16 w-[4px] rounded-full bg-[#C9B8F5] opacity-60" />
        {COUNSEL.map((c, i) => (
          <motion.button key={c.name} onClick={() => setPick(i)} whileTap={{ scale: 0.97 }}
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1, duration: 0.45, ease }}
            className={`relative flex w-full items-center gap-7 rounded-[44px] border p-8 text-left transition-colors ${pick === i ? 'border-white/70 bg-white/15' : 'border-white/15 bg-white/[0.06]'}`}>
            <span className="num absolute -left-[92px] top-1/2 flex h-[80px] w-[80px] -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#07080d] bg-white text-[36px] font-bold text-[#0E0F11]">{i + 1}</span>
            <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-[34px] bg-white/[0.07]"><Ico n={COUNSEL_ICON[i]} size={90} /></div>
            <div className="min-w-0">
              <p className="text-[26px] font-bold text-[#C9B8F5]">{COUNSEL_TAG[i]}</p>
              <p className="text-[42px] font-bold leading-tight">{c.name}</p>
              <p className="mt-1 text-[28px] text-white/60">{c.desc}</p>
            </div>
          </motion.button>
        ))}
      </div>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.45, ease }}
        className="mt-auto flex items-center gap-8 rounded-[44px] border border-white/15 bg-white/[0.06] p-8">
        <QR />
        <div className="flex-1">
          <p className="text-[40px] font-bold leading-snug">{pick === null ? '휴대폰으로 이어 보기' : COUNSEL[pick].name}</p>
          
        </div>
        <Pressable whileTap={tap} onClick={() => show('관리사무소에 상담을 요청했어요')}
          className="shrink-0 rounded-full bg-[#C9B8F5] px-9 py-6 text-[32px] font-bold text-[#0E0F11]">상담 요청</Pressable>
      </motion.div>
    </Frame>
  );
}

function QR() {
  // 장식용 QR 무늬 (고정 패턴)
  const cells = Array.from({ length: 121 }, (_, i) => ((i * 37 + (i % 7) * 11) % 5) < 2);
  const finder = (x: number, y: number) => (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
  return (
    <div className="grid h-[150px] w-[150px] shrink-0 grid-cols-11 gap-[2px] rounded-[20px] bg-white p-3">
      {cells.map((on, i) => { const x = i % 11, y = Math.floor(i / 11); return <span key={i} className={`rounded-[2px] ${finder(x, y) || on ? 'bg-[#0E0F11]' : ''}`} />; })}
    </div>
  );
}

/* ───────── 오늘 우리 동: 층별 하루 데시벨 (공용 · 층 평균만) ───────── */
export function FloorSheet({ onClose, onPost }: { onClose: () => void; onPost: () => void }) {
  const floors = Object.keys(FLOOR_DB).map(Number).sort((a, b) => b - a);
  const all = floors.flatMap((f) => FLOOR_DB[f].map((v, i) => ({ f, i, v })));
  const avgOf = (f: number) => Math.round(FLOOR_DB[f].reduce((a, b) => a + b, 0) / FLOOR_DB[f].length);
  const quiet = floors.reduce((a, b) => (avgOf(a) <= avgOf(b) ? a : b));
  const hourAvg = FLOOR_HOURS.map((_, i) => Math.round(floors.reduce((s, f) => s + FLOOR_DB[f][i], 0) / floors.length));
  const calm = hourAvg.indexOf(Math.min(...hourAvg));
  const over = all.filter((x) => x.v > THRESHOLD).length;
  const posts = useSai((s) => s.saiPosts);
  return (
    <Frame icon="map" title="오늘 우리 동" sub={<><span className="flex items-center gap-2"><Layers size={26} />층 평균</span><span className="flex items-center gap-2"><EyeOff size={26} />집 구분 없음</span></>} onClose={onClose} toast={null}>
      <div className="grid grid-cols-3 gap-4">
        {[['가장 조용한 층', `${quiet}층`, 'night'], ['가장 조용한 시간', `${FLOOR_HOURS[calm]}시`, 'dawn'], ['기준을 넘은 순간', `${over}번`, 'report']].map(([l, v, ic], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4, ease }}
            className="flex items-center gap-4 rounded-[36px] border border-white/15 bg-white/[0.06] p-6">
            <Ico n={ic} size={72} />
            <div><p className="text-[24px] text-white/60">{l}</p><p className="num text-[44px] font-bold leading-tight">{v}</p></div>
          </motion.div>
        ))}
      </div>
      {/* 층 × 시간 열지도 */}
      <div className="mt-6 rounded-[44px] border border-white/15 bg-white/[0.05] p-6">
        <div className="grid grid-cols-[90px_repeat(6,1fr)] gap-2">
          <span />
          {FLOOR_HOURS.map((h) => <span key={h} className="num text-center text-[24px] font-bold text-white/60">{h}시</span>)}
          {floors.map((f, r) => (
            <FloorRow key={f} f={f} r={r} />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-end gap-6 text-[22px] text-white/60">
          {[['#8FC7B1', '조용'], ['#F7B98F', '조금'], ['#FF8A3D', '크게']].map(([c, l]) => <span key={l} className="flex items-center gap-2"><span className="h-4 w-4 rounded-full" style={{ background: c }} />{l}</span>)}
          <span>· 기준 {THRESHOLD}dB</span>
        </div>
      </div>
      {/* 사이포스트 공유 */}
      <motion.button whileTap={tap} onClick={onPost} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4, ease }}
        className="shine mt-auto flex items-center gap-6 rounded-[44px] p-7 text-left text-[#0E0F11]" style={{ background: 'linear-gradient(160deg, #D9CDFB 0%, #C4B2F4 100%)' }}>
        <Ico n="post" size={96} />
        <div className="min-w-0 flex-1">
          <p className="text-[24px] font-bold">사이포스트 · 이웃끼리 나눈 질문 {posts.length}개</p>
          <p className="truncate text-[36px] font-bold"><span className="num">{posts[0]?.at}</span>쯤 {posts[0]?.sound}, 같은 시간에 들으셨나요?</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#0E0F11] px-7 py-4 text-[28px] font-bold text-white">함께 보기</span>
      </motion.button>
    </Frame>
  );
}

function FloorRow({ f, r }: { f: number; r: number }) {
  return (
    <>
      <span className="num flex items-center text-[28px] font-bold">{f}F</span>
      {FLOOR_DB[f].map((v, i) => (
        <motion.span key={i} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + r * 0.03 + i * 0.015, duration: 0.3 }}
          className="num flex h-[62px] items-center justify-center rounded-[16px] text-[26px] font-bold"
          style={{ background: `${dbColor(v)}${v > THRESHOLD ? 'cc' : '55'}`, color: v > THRESHOLD ? '#0E0F11' : '#fff' }}>{v}</motion.span>
      ))}
    </>
  );
}
