import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BellRing, Building2, Check, ChevronsRight, House, Lock, Pointer, RotateCcw, Users, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CHAPTERS, STEPS, markClicked, prepareStep, setGuide, skipStep, stepPath, useGuide, type Step } from '../lib/guide';

export const GUIDE_BAR_H = 112;
const ease = [0.22, 1, 0.36, 1] as const;
const CH_ICON: ReactNode[] = [<House size={22} />, <BellRing size={22} />, <Building2 size={22} />];
const chSteps = (c: number) => STEPS.map((s, i) => [s, i] as const).filter(([s]) => s.chapter === c);

/**
 * 기능 안내 레이어 (기기 화면 위에 겹쳐요). 처음 쓰는 사람에게 기능을 하나씩 설명해요.
 * - 짚는 곳: 퍼지는 링 + 주변을 살짝 어둡게 + 설명 카드(기능 이름 · 무엇이고 왜 있는지 · 해 볼 일)
 * - 아래 바: 장별 진행, 지금 기능, 건너뛰기, 다음 기기로 자동 이동
 * - 기기가 바뀔 때 2초 남짓 ‘장(章) 카드’로 어디서 무엇을 하는지 먼저 보여 줘요
 */
export function GuideLayer() {
  const g = useGuide();
  const nav = useNavigate();
  const loc = useLocation();
  const step = g.cur >= 0 ? STEPS[g.cur] : null;
  const ch = step ? CHAPTERS[step.chapter] : null;
  const here = !!step && loc.pathname === stepPath(g.cur);

  // 지금 단계의 버튼을 누르면 그 단계 끝 (상태로 판단하는 단계는 제외)
  useEffect(() => {
    if (!g.on || !step || step.doneIf || step.next) return;
    const sel = step.doneOn ?? step.targets.map((t) => t[0]).join(',');
    const on = (e: Event) => { const t = e.target as Element | null; if (t?.closest?.(sel)) markClicked(step.key); };
    document.addEventListener('click', on, true);
    return () => document.removeEventListener('click', on, true);
  }, [g.on, step]);

  // 다른 기기로 넘어가야 하면 잠깐 보여 주고 자동 이동
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (!g.on || !step || here) { setLeaving(false); return; }
    setLeaving(true);
    const id = setTimeout(() => nav(stepPath(g.cur)), 1800);
    return () => clearTimeout(id);
  }, [g.on, g.cur, here]); // eslint-disable-line react-hooks/exhaustive-deps

  // 장 카드: 기기(장)가 바뀌어 처음 들어올 때만
  const [chapter, setChapter] = useState<number | null>(null);
  const shown = useRef<number>(-1);
  useEffect(() => {
    if (!g.on || !here || !step || shown.current === step.chapter) return;
    shown.current = step.chapter;
    let hide = 0;
    // 날아 들어오는 영상이 끝난 뒤에 장 카드를 보여 줘요
    const show = () => { if (document.documentElement.dataset.intro === '1') { wait = window.setTimeout(show, 300); return; } setChapter(step.chapter); hide = window.setTimeout(() => setChapter(null), 2200); };
    let wait = window.setTimeout(show, 50);
    return () => { clearTimeout(wait); clearTimeout(hide); };
  }, [g.on, here, step]);

  // 누를 곳 찾기 (가볍게 0.25초마다)
  const [spot, setSpot] = useState<{ r: DOMRect; label: string } | null>(null);
  useEffect(() => {
    if (!g.on || !here || !step) { setSpot(null); return; }
    const find = () => {
      if (document.documentElement.dataset.intro === '1') { setSpot(null); return; } // 날아 들어오는 영상이 끝난 뒤에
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
            data-guide-spot className="pointer-events-none fixed z-[60]"
            style={{ left: spot.r.x - 10, top: spot.r.y - 10, width: spot.r.width + 20, height: spot.r.height + 20 }}>
            <span className="absolute inset-0 rounded-[28px] border-[3px] border-[#C9B8F5]" style={{ outline: '200vmax solid rgb(4 5 9 / 0.5)' }} />
            <span className="g-pulse absolute inset-0 rounded-[28px] border-[3px] border-[#C9B8F5]" />
            <Tip r={spot.r} n={g.cur + 1} total={STEPS.length} step={step!} label={spot.label} onNext={() => markClicked(step!.key)} />
          </motion.div>
      )}

      {/* 장 카드 */}
      <AnimatePresence>
        {chapter !== null && (
          <motion.button key={chapter} onClick={() => setChapter(null)} aria-label="안내 닫기"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#05060a]/88 text-white">
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.1 }}
              className="num text-[18px] font-bold tracking-[0.2em] text-white/50">CHAPTER {chapter + 1} / 3</motion.span>
            <motion.span initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.15 }}
              className="mt-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#C9B8F5] text-[#0E0F11] [&>svg]:h-11 [&>svg]:w-11">{CH_ICON[chapter]}</motion.span>
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.22 }}
              className="mt-6 text-[44px] font-bold leading-tight">{CHAPTERS[chapter].device}</motion.span>
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.3 }}
              className="mt-4 flex items-center gap-2 text-[20px] font-bold text-white/75">
              <Scope s={CHAPTERS[chapter].scope} /> {CHAPTERS[chapter].sub} <span className="num text-white/45">· {chSteps(chapter).length}단계</span>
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
          <ol className="hidden shrink-0 items-center gap-2 md:flex" aria-label="시연 장">
            {CHAPTERS.map((c, ci) => {
              const list = chSteps(ci), n = list.filter(([, i]) => g.done[i]).length, ok = n === list.length, now = step?.chapter === ci;
              return (
                <li key={c.device} className="flex items-center gap-2" aria-current={now ? 'step' : undefined}>
                  <span className={`num relative flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-bold transition-colors duration-500 ${ok ? 'bg-[#8FC7B1] text-[#07080d]' : now ? 'bg-[#C9B8F5] text-[#0E0F11]' : 'bg-white/10 text-white/55'}`}>
                    {ok ? <Check size={17} strokeWidth={3} /> : ci + 1}
                    {now && <span className="g-pulse absolute inset-0 rounded-full border-2 border-[#C9B8F5]" />}
                  </span>
                  <span className="h-1.5 w-12 overflow-hidden rounded-full bg-white/12">
                    <span className="block h-full rounded-full bg-[#8FC7B1] transition-[width] duration-500" style={{ width: `${(n / list.length) * 100}%` }} />
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="min-w-0 flex-1">
              <motion.div key={`${g.cur}-${here}-${spot?.label ?? ''}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, ease }}>
                {g.all ? (
                  <>
                    <p className="flex items-center gap-2 text-[15px] font-bold text-[#8FC7B1]"><Check size={16} strokeWidth={3} /> 3장 모두 봤어요</p>
                    <p className="truncate text-[22px] font-bold">기능 {STEPS.length}가지를 모두 눌러 봤어요</p>
                  </>
                ) : step && !here ? (
                  <>
                    <p className="flex items-center gap-2 text-[15px] font-bold text-white/60"><Check size={16} strokeWidth={3} className="text-[#8FC7B1]" /> 잘했어요 · 다음 기기로 넘어가요</p>
                    <p className="flex items-center gap-2 truncate text-[22px] font-bold"><Scope s={ch!.scope} />{ch!.device}</p>
                  </>
                ) : step ? (
                  <>
                    <p className="flex items-center gap-2 text-[15px] font-bold text-white/60"><Scope s={ch!.scope} />{ch!.device} <span className="num text-white/40">· {chSteps(step.chapter).findIndex(([, i]) => i === g.cur) + 1}/{chSteps(step.chapter).length}</span></p>
                    <p className="truncate text-[22px] font-bold">{step.title} <span className="text-[#C9B8F5]">— {spot?.label || step.hint}</span></p>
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
              <button onClick={() => nav(stepPath(g.cur))} className="relative flex items-center gap-2 overflow-hidden rounded-full bg-[#C9B8F5] px-6 py-3 text-[17px] font-bold text-[#0E0F11]">
                {leaving && <motion.span key={g.cur} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.8, ease: 'linear' }} className="absolute inset-0 origin-left bg-white/45" />}
                <span className="relative flex items-center gap-2">이동 <ArrowRight size={18} /></span>
              </button>
            ) : (
              <>
                {step && <Btn onClick={() => skipStep(g.cur)} icon={<ChevronsRight size={18} />}>건너뛰기</Btn>}
                <Btn onClick={() => nav('/')} icon={<House size={18} />}>홈</Btn>
              </>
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

/** 짚는 곳 옆 설명 카드: 위쪽 공간이 넉넉하면 위, 아니면 아래, 둘 다 좁으면 안쪽 위. 화면 밖으로 나가지 않게 좌우를 맞춰요 */
const TIP_W = 360, TIP_H = 210;
function Tip({ r, n, total, step, label, onNext }: { r: DOMRect; n: number; total: number; step: Step; label: string; onNext: () => void }) {
  const pos = r.top > TIP_H + 24 ? 'above' : innerHeight - r.bottom > TIP_H + 24 + GUIDE_BAR_H ? 'below' : 'inside';
  const boxX = r.x - 10, cx = r.x + r.width / 2;
  const left = Math.min(Math.max(cx - TIP_W / 2, 12), innerWidth - TIP_W - 12) - boxX;
  const arrow = Math.min(Math.max(cx - boxX - left, 24), TIP_W - 24);
  const vert = pos === 'above' ? { bottom: '100%', marginBottom: 14 } : pos === 'below' ? { top: '100%', marginTop: 14 } : { top: 18 };
  return (
    <motion.span initial={{ opacity: 0, y: pos === 'above' ? 8 : -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease, delay: 0.1 }}
      className="absolute block rounded-[22px] bg-white p-5 text-left text-[#0E0F11] shadow-[0_18px_50px_rgb(0_0_0/0.45)]" style={{ left, width: TIP_W, ...vert }}>
      {pos !== 'inside' && <span className={`absolute h-3.5 w-3.5 -translate-x-1/2 rotate-45 bg-white ${pos === 'above' ? '-bottom-1.5' : '-top-1.5'}`} style={{ left: arrow }} />}
      <span className="flex items-center gap-2.5">
        <span className="num flex h-8 min-w-8 items-center justify-center rounded-full bg-[#C9B8F5] px-2 text-[15px] font-bold">{n}</span>
        <span className="text-[20px] font-bold leading-tight">{step.title}</span>
        <span className="num ml-auto text-[14px] font-bold text-[#0E0F11]/40">{n}/{total}</span>
      </span>
      <span className="mt-2.5 block text-[16px] leading-[1.55] text-[#0E0F11]/75">{step.desc}</span>
      {step.next ? (
        <button onClick={onNext} className="pointer-events-auto mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#0E0F11] py-3 text-[17px] font-bold text-white transition active:scale-[0.97]">
          다음 <ArrowRight size={18} />
        </button>
      ) : (
        <span className="mt-3.5 flex items-center gap-2 rounded-xl bg-[#C9B8F5]/35 px-3.5 py-2.5 text-[16px] font-bold text-[#3b2f6b]">
          <Pointer size={18} className="shrink-0 text-[#6b55c9]" /> {label}
        </span>
      )}
    </motion.span>
  );
}
