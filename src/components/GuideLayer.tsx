import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BellRing, Check, House, Lock, MessagesSquare, Moon, RotateCcw, Users, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { STEPS, prepareStep, setGuide, useGuide } from '../lib/guide';

export const GUIDE_BAR_H = 112;
const ease = [0.22, 1, 0.36, 1] as const;
const STEP_ICON: ReactNode[] = [<BellRing size={22} />, <House size={22} />, <Moon size={22} />, <MessagesSquare size={22} />];

/**
 * 시연 가이드 레이어 (기기 화면 위에 겹쳐요).
 * - 누를 곳: 퍼지는 링 + 주변을 살짝 어둡게 + 번호 말풍선
 * - 아래 가이드 바: 4단계 진행, 지금 할 일 한 줄, 다음 기기로 자동 이동
 * - 기기가 바뀔 때 2초 남짓 ‘장(章) 카드’로 어디서 무엇을 하는지 먼저 보여 줘요
 */
export function GuideLayer() {
  const g = useGuide();
  const nav = useNavigate();
  const loc = useLocation();
  const step = g.cur >= 0 ? STEPS[g.cur] : null;
  const here = !!step && loc.pathname === step.path;

  // 다른 기기로 넘어가야 하면 잠깐 보여 주고 자동 이동
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (!g.on || !step || here) { setLeaving(false); return; }
    setLeaving(true);
    const id = setTimeout(() => nav(step.path), 1800);
    return () => clearTimeout(id);
  }, [g.on, g.cur, here]); // eslint-disable-line react-hooks/exhaustive-deps

  // 장 카드: 기기가 바뀌는 단계(1·2·3)에 처음 들어올 때만
  const [chapter, setChapter] = useState<number | null>(null);
  const shown = useRef<number>(-1);
  useEffect(() => {
    if (!g.on || !here || g.cur < 0 || g.cur > 2 || shown.current === g.cur) return;
    shown.current = g.cur; setChapter(g.cur);
    const id = setTimeout(() => setChapter(null), 2200);
    return () => clearTimeout(id);
  }, [g.on, here, g.cur]);

  // 누를 곳 찾기 (가볍게 0.25초마다)
  const [spot, setSpot] = useState<{ r: DOMRect; label: string } | null>(null);
  useEffect(() => {
    if (!g.on || !here || !step) { setSpot(null); return; }
    const find = () => {
      for (const [sel, label] of step.targets) {
        const el = document.querySelector(sel) as HTMLElement | null;
        const r = el?.getBoundingClientRect();
        if (r && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight) {
          setSpot((p) => (p && p.label === label && Math.abs(p.r.x - r.x) < 1 && Math.abs(p.r.y - r.y) < 1 && Math.abs(p.r.width - r.width) < 1 ? p : { r, label }));
          return;
        }
      }
      setSpot(null);
    };
    find();
    const id = setInterval(find, 250);
    return () => clearInterval(id);
  }, [g.on, here, step]);

  if (!g.on) return null;
  const restart = () => nav(prepareStep(0));

  return (
    <>
      {/* 누를 곳 */}
      {spot && chapter === null && (
          <motion.div key={`${g.cur}-${spot.label}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease }}
            className="pointer-events-none fixed z-[60]"
            style={{ left: spot.r.x - 10, top: spot.r.y - 10, width: spot.r.width + 20, height: spot.r.height + 20 }}>
            <span className="absolute inset-0 rounded-[28px] border-[3px] border-[#C9B8F5]" style={{ outline: '200vmax solid rgb(4 5 9 / 0.5)' }} />
            <span className="g-pulse absolute inset-0 rounded-[28px] border-[3px] border-[#C9B8F5]" />
            <Tip r={spot.r} n={g.cur + 1} label={spot.label} />
          </motion.div>
      )}

      {/* 장 카드 */}
      <AnimatePresence>
        {chapter !== null && (
          <motion.button key={chapter} onClick={() => setChapter(null)} aria-label="안내 닫기"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#05060a]/88 text-white">
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.1 }}
              className="num text-[18px] font-bold tracking-[0.2em] text-white/50">STEP {chapter + 1} / 4</motion.span>
            <motion.span initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.15 }}
              className="mt-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#C9B8F5] text-[#0E0F11] [&>svg]:h-11 [&>svg]:w-11">{STEP_ICON[chapter]}</motion.span>
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.22 }}
              className="mt-6 text-[44px] font-bold leading-tight">{STEPS[chapter].title}</motion.span>
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.3 }}
              className="mt-4 flex items-center gap-2 text-[20px] font-bold text-white/75">
              <Scope s={STEPS[chapter].scope} /> {STEPS[chapter].device}
            </motion.span>
            <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 2.1, ease: 'linear' }}
              className="mt-10 h-[3px] w-40 origin-left rounded-full bg-white/40" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* 가이드 바 */}
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease }}
        className="fixed inset-x-0 bottom-4 z-[65] flex justify-center px-4">
        <div className="flex w-full max-w-[1040px] items-center gap-5 rounded-[28px] border border-white/15 bg-[#11131c] px-5 py-3.5 text-white">
          <ol className="hidden shrink-0 items-center gap-1.5 md:flex" aria-label="시연 단계">
            {STEPS.map((s, i) => {
              const ok = g.done[s.key]; const now = i === g.cur;
              return (
                <li key={s.key} className="flex items-center gap-1.5">
                  <span aria-current={now ? 'step' : undefined}
                    className={`num relative flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-bold transition-colors duration-500 ${ok ? 'bg-[#8FC7B1] text-[#07080d]' : now ? 'bg-[#C9B8F5] text-[#0E0F11]' : 'bg-white/10 text-white/55'}`}>
                    {ok ? <Check size={17} strokeWidth={3} /> : i + 1}
                    {now && <span className="g-pulse absolute inset-0 rounded-full border-2 border-[#C9B8F5]" />}
                  </span>
                  {i < 3 && <span className={`h-[2px] w-5 rounded-full transition-colors duration-500 ${ok ? 'bg-[#8FC7B1]' : 'bg-white/15'}`} />}
                </li>
              );
            })}
          </ol>

          <div className="min-w-0 flex-1">
              <motion.div key={`${g.cur}-${here}-${spot?.label ?? ''}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, ease }}>
                {g.all ? (
                  <>
                    <p className="flex items-center gap-2 text-[15px] font-bold text-[#8FC7B1]"><Check size={16} strokeWidth={3} /> 4단계 모두 봤어요</p>
                    <p className="truncate text-[22px] font-bold">신호 한 번이 건물 전체의 배려시간이 됐어요</p>
                  </>
                ) : step && !here ? (
                  <>
                    <p className="flex items-center gap-2 text-[15px] font-bold text-white/60"><Check size={16} strokeWidth={3} className="text-[#8FC7B1]" /> 잘했어요 · 다음 기기로 넘어가요</p>
                    <p className="flex items-center gap-2 truncate text-[22px] font-bold"><Scope s={step.scope} />{step.device}</p>
                  </>
                ) : step ? (
                  <>
                    <p className="flex items-center gap-2 text-[15px] font-bold text-white/60"><Scope s={step.scope} />{step.device} <span className="num text-white/40">· {g.cur + 1}/4</span></p>
                    <p className="truncate text-[22px] font-bold">{step.title} <span className="text-[#C9B8F5]">— {spot?.label ?? step.hint}</span></p>
                  </>
                ) : null}
              </motion.div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {g.all ? (
              <>
                <Btn onClick={restart} icon={<RotateCcw size={18} />}>처음부터</Btn>
                <Btn primary onClick={() => { setGuide(false); nav('/'); }} icon={<House size={18} />}>홈으로</Btn>
              </>
            ) : step && !here ? (
              <button onClick={() => nav(step.path)} className="relative flex items-center gap-2 overflow-hidden rounded-full bg-[#C9B8F5] px-6 py-3 text-[17px] font-bold text-[#0E0F11]">
                {leaving && <motion.span key={g.cur} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.8, ease: 'linear' }} className="absolute inset-0 origin-left bg-white/45" />}
                <span className="relative flex items-center gap-2">이동 <ArrowRight size={18} /></span>
              </button>
            ) : (
              <Btn onClick={() => nav('/')} icon={<House size={18} />}>홈</Btn>
            )}
            <button onClick={() => { setGuide(false); }} aria-label="안내 끄기" className="group relative flex h-11 w-11 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white">
              <X size={20} />
              <span role="tooltip" className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-[14px] font-bold text-[#0E0F11] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">안내 끄기</span>
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function Scope({ s }: { s: '개인' | '공용' }) {
  return s === '개인'
    ? <span className="flex items-center gap-1 text-[#C9B8F5]"><Lock size={15} />개인</span>
    : <span className="flex items-center gap-1 text-[#8FC7B1]"><Users size={15} />공용</span>;
}

function Btn({ children, icon, onClick, primary }: { children: ReactNode; icon: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold transition active:scale-95 ${primary ? 'bg-[#C9B8F5] text-[#0E0F11]' : 'bg-white/10 hover:bg-white/15'}`}>{icon}{children}</button>
  );
}

/** 누를 곳 옆 번호 말풍선: 화면 위쪽 공간이 넉넉하면 위, 아니면 아래 */
function Tip({ r, n, label }: { r: DOMRect; n: number; label: string }) {
  const above = r.top > 110;
  return (
    <span className={`g-bob absolute left-1/2 flex w-max -translate-x-1/2 flex-col items-center ${above ? 'bottom-full mb-3' : 'top-full mt-3 flex-col-reverse'}`}>
      <span className="flex items-center gap-2.5 whitespace-nowrap rounded-full bg-white py-2 pl-2 pr-5 text-[18px] font-bold text-[#0E0F11]">
        <span className="num flex h-8 w-8 items-center justify-center rounded-full bg-[#C9B8F5] text-[15px]">{n}</span>{label}
      </span>
      <span className={`h-3 w-3 rotate-45 bg-white ${above ? '-mt-1.5' : '-mb-1.5'}`} />
    </span>
  );
}

