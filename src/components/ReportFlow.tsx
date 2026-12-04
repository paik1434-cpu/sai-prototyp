import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { composeMessage, composeTimeRange, DIRECTIONS, SOUNDS, TIME_SLOTS } from '../lib/composeMessage';
import type { Direction, SoundType, TimeSlot } from '../lib/types';
import { useSai } from '../store/useSaiStore';
import { play } from '../lib/sfx';
import { TextComposer } from './TextComposer';
import { PenLine } from 'lucide-react';

export const COMPLAINT_SUGGEST = ['늦은 시간에 쿵쿵 소리가 들려 쉬기 어려웠어요', '아이가 잠드는 시간이라 조금만 살펴 주시면 고마워요', '밤 10시 이후엔 조금만 조심해 주실 수 있을까요?', '혹시 의자 끄는 소리였을까요?', '늘 신경 써 주셔서 고마워요'];

/** 블렌더로 만든 3D 아이콘 */
/** 피그마에서 그린 2D 듀오톤 아이콘 (public/icons2d) */
export const icon3d = (n: string) => `${import.meta.env.BASE_URL}icons2d/${n}.svg`;

export function Icon3D({ name, size = 160, float = false, delay = 0 }: { name: string; size?: number; float?: boolean; delay?: number }) {
  return (
    <motion.img src={icon3d(name)} alt="" aria-hidden draggable={false} width={size} height={size}
      className="pointer-events-none select-none will-change-transform" style={{ padding: size * 0.1 }}
      animate={float ? { y: [0, -8, 0] } : undefined}
      transition={float ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay } : undefined} />
  );
}

type Step = 'when' | 'what' | 'where' | 'check' | 'done';
const STEPS: Step[] = ['when', 'what', 'where', 'check'];
const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;

const WHEN: { v: TimeSlot; icon: string }[] = [{ v: 'evening', icon: 'evening' }, { v: 'night', icon: 'night' }, { v: 'dawn', icon: 'dawn' }];
const WHAT: { v: SoundType; icon: string }[] = [{ v: 'footstep', icon: 'footstep' }, { v: 'furniture', icon: 'furniture' }, { v: 'music', icon: 'music' }, { v: 'etc', icon: 'etc' }];
const WHERE: { v: Direction; icon: string }[] = [{ v: 'up', icon: 'up' }, { v: 'side', icon: 'side' }, { v: 'unknown', icon: 'unknown' }];
const SCALE: Record<string, number> = { etc: 1.15, unknown: 1.15, done: 1.2 };

/**
 * 키오스크 소음 신고 — 한 화면에 질문 하나, 큰 3D 아이콘 카드만 누르면 다음으로 넘어가요.
 * 글은 고른 것의 이름만 보이고, 전해질 문장은 마지막에 한 줄로만 보여요.
 */
export function ReportFlow({ me = '702', onClose, inIntercom = false }: { me?: string; onClose: () => void; inIntercom?: boolean }) {
  const [step, setStep] = useState<Step>('when');
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [sound, setSound] = useState<SoundType | null>(null);
  const [dir, setDir] = useState<Direction | null>(null);
  const [custom, setCustom] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const submit = useSai((s) => s.submitComplaint);
  const idx = STEPS.indexOf(step);
  const back = () => (idx > 0 ? setStep(STEPS[idx - 1]) : onClose());
  const next = (s: Step) => setTimeout(() => setStep(s), 320);
  const picked = [slot && WHEN.find((w) => w.v === slot)!.icon, sound && WHAT.find((w) => w.v === sound)!.icon, dir && WHERE.find((w) => w.v === dir)!.icon];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 flex flex-col bg-[#07080d]/95 px-10 pb-12 pt-10 text-white">
      {/* 머리: 뒤로 · 진행 · 닫기 */}
      {step !== 'done' && (
        <div className="flex items-center gap-5">
          <button data-sfx="back" onClick={back} aria-label="이전" className="glass flex h-[84px] w-[84px] items-center justify-center rounded-full border border-white/20"><ArrowLeft size={38} /></button>
          <div className="flex flex-1 items-center justify-center gap-4">
            {STEPS.slice(0, 3).map((s, i) => (
              <motion.div key={s} layout className={`flex h-[84px] items-center justify-center rounded-full border ${i === idx ? 'border-white/60 bg-white/20' : 'border-white/15 bg-white/5'}`} style={{ width: picked[i] ? 120 : 84 }}>
                {picked[i] ? <motion.img key={picked[i]} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} src={icon3d(picked[i]!)} className="h-[72px] w-[72px]" alt="" /> : <span className="num text-[30px] font-bold text-white/50">{i + 1}</span>}
              </motion.div>
            ))}
          </div>
          <button data-sfx="back" onClick={onClose} aria-label="닫기" className="glass flex h-[84px] w-[84px] items-center justify-center rounded-full border border-white/20"><X size={38} /></button>
        </div>
      )}

      <div className="relative mt-8 min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={step} className="absolute inset-0 flex flex-col"
            initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -80 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            {step === 'when' && (
              <Question title="언제 들렸나요?">
                <Cards cols={3} items={WHEN.map((w) => ({ key: w.v, icon: w.icon, label: TIME_SLOTS[w.v].label, sub: TIME_SLOTS[w.v].hours, on: slot === w.v, pick: () => { setSlot(w.v); next('what'); } }))} />
              </Question>
            )}
            {step === 'what' && (
              <Question title="어떤 소리였나요?">
                <Cards cols={2} items={WHAT.map((w) => ({ key: w.v, icon: w.icon, label: SOUNDS[w.v].label, on: sound === w.v, pick: () => { setSound(w.v); next('where'); } }))} />
              </Question>
            )}
            {step === 'where' && (
              <Question title="어느 쪽에서 들렸나요?">
                <Cards cols={3} items={WHERE.map((w) => ({ key: w.v, icon: w.icon, label: DIRECTIONS[w.v], on: dir === w.v, pick: () => { setDir(w.v); next('check'); } }))} />
              </Question>
            )}
            {step === 'check' && slot && sound && dir && (
              <Check slot={slot} sound={sound} dir={dir} picked={picked as string[]} custom={custom} onWrite={() => setWriting(true)} onSend={() => {
                play('send');
                submit({ direction: dir, timeSlot: slot, timeRange: composeTimeRange(slot), soundType: sound, message: custom ?? composeMessage(slot, sound) }, me);
                setStep('done');
              }} />
            )}
            {step === 'done' && <Done me={me} onClose={onClose} inIntercom={inIntercom} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {writing && <TextComposer title="내 말로 직접 쓰기" placeholder="불편했던 점을 편하게 써 주세요. 부드러운 말로 다듬어 전해요" suggestions={COMPLAINT_SUGGEST}
          onClose={() => setWriting(false)} onDone={(t) => { setCustom(t); setWriting(false); }} doneLabel="이 글로" />}
      </AnimatePresence>
    </motion.div>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <h2 className="text-center text-[64px] font-bold leading-tight">{title}</h2>
      <div className="mt-8 min-h-0 flex-1">{children}</div>
    </>
  );
}

function Cards({ cols, items }: { cols: 2 | 3; items: { key: string; icon: string; label: string; sub?: string; on: boolean; pick: () => void }[] }) {
  const stack = cols === 3; // 세 개는 세로로 크게 쌓고, 네 개는 2×2
  return (
    <div className={`grid h-full w-full gap-6 ${stack ? 'grid-rows-3' : 'grid-cols-2 grid-rows-2'}`}>
      {items.map((it, i) => (
        <motion.button key={it.key} data-sfx="select" onClick={it.pick}
          initial={{ opacity: 0, y: 60, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: it.on ? 1.03 : 1 }} transition={{ ...spring, delay: 0.05 + i * 0.08 }}
          whileHover={{ y: -6 }} whileTap={{ scale: 0.95 }}
          className={`spot group relative flex items-center overflow-hidden rounded-[56px] border ${stack ? 'flex-row gap-10 px-14' : 'flex-col justify-center gap-4'} ${it.on ? 'shine border-white/70 bg-white/20' : 'border-white/15 bg-white/[0.07]'}`}>
          <div className={`pointer-events-none absolute h-56 w-56 rounded-full bg-white/10 blur-3xl ${stack ? 'left-14' : 'top-10'}`} />
          <motion.div className="transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3" style={{ scale: SCALE[it.icon] ?? 1 }}>
            <Icon3D name={it.icon} size={stack ? 290 : 300} float delay={i * 0.4} />
          </motion.div>
          <div className={stack ? 'text-left' : 'text-center'}>
            <p className="text-[72px] font-bold leading-none">{it.label}</p>
            {it.sub && <p className="num mt-4 text-[36px] font-bold text-white/55">{it.sub}</p>}
          </div>
        </motion.button>
      ))}
    </div>
  );
}

function Check({ slot, sound, dir, picked, onSend, custom, onWrite }: { slot: TimeSlot; sound: SoundType; dir: Direction; picked: string[]; onSend: () => void; custom: string | null; onWrite: () => void }) {
  const labels = [TIME_SLOTS[slot].label, SOUNDS[sound].label, DIRECTIONS[dir]];
  return (
    <>
      <h2 className="text-center text-[64px] font-bold leading-tight">이렇게 전할게요</h2>
      <div className="mt-12 flex items-end justify-center gap-4">
        {picked.map((p, i) => (
          <motion.div key={p} className="flex flex-col items-center" initial={{ opacity: 0, y: 40, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: 0.1 + i * 0.12 }}>
            <Icon3D name={p} size={220} float delay={i * 0.5} />
            <span className="glass mt-2 rounded-full border border-white/20 px-7 py-3 text-[34px] font-bold">{labels[i]}</span>
          </motion.div>
        ))}
      </div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        className="mx-auto mt-10 max-w-[860px] rounded-[40px] border border-white/15 bg-white/[0.06] px-10 py-7 text-center text-[32px] leading-snug text-white/85">
        “{custom ?? composeMessage(slot, sound)}”
      </motion.p>
      <motion.button whileTap={{ scale: 0.95 }} onClick={onWrite} className="mx-auto mt-5 flex items-center gap-3 rounded-full border-2 border-[#C9B8F5]/70 px-9 py-4 text-[30px] font-bold text-[#C9B8F5]">
        <PenLine size={34} /> {custom ? '다시 쓰기' : '내 말로 직접 쓰기'}
      </motion.button>
      <p className="mt-5 text-center text-[24px] text-white/55">이름 · 호수는 전해지지 않아요</p>
      <motion.button whileTap={{ scale: 0.95 }} onClick={onSend} data-sfx="none"
        className="shine mt-auto flex items-center justify-center gap-4 rounded-full py-8 text-[44px] font-bold text-[#0E0F11]" style={{ background: 'linear-gradient(135deg,#f7a8e0,#b99cf7 50%,#7aa7f7)' }}>
        <img src={icon3d('report')} alt="" className="h-[84px] w-[84px] -my-4" /> 익명으로 보내기
      </motion.button>
    </>
  );
}

function Done({ me, onClose, inIntercom }: { me: string; onClose: () => void; inIntercom: boolean }) {
  const [left, setLeft] = useState(8);
  useEffect(() => { const t = setInterval(() => setLeft((l) => l - 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (left <= 0) onClose(); }, [left, onClose]);
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 12 }}>
        <Icon3D name="done" size={340} float />
      </motion.div>
      <motion.h2 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-4 text-[72px] font-bold">전해졌어요</motion.h2>
      <p className="num mt-2 text-[44px] font-bold text-[#8FC7B1]">A-1203-07</p>
      <div className="mt-10 flex items-center gap-6 rounded-[40px] border border-white/15 bg-white/[0.06] px-10 py-6">
        <Icon3D name="counsel" size={120} />
        <p className="text-left text-[34px] font-bold leading-snug">{inIntercom ? <>진행 상황은<br /><span className="text-[#C9B8F5]">민원 · 보낸 민원</span>에서 볼 수 있어요</> : <>진행 상황은<br /><span className="text-[#C9B8F5]">{me}호 인터폰</span>으로 알려 드려요</>}</p>
      </div>
      <button onClick={onClose} className="mt-auto w-full rounded-full border border-white/20 bg-white/10 py-7 text-[36px] font-bold">{inIntercom ? '진행 상황 보기' : '처음으로'} <span className="num text-white/50">· {left}초</span></button>
    </div>
  );
}
