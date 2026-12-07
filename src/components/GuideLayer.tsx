import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Building2, Check, ChevronsRight, Hand, House, Lock, RotateCcw, Users, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CHAPTERS, STEPS, chSteps, enterChapter, markSeen, prepareStep, replayChapter, setGuide, skipChapter, unsee, useGuide, type Step } from '../lib/guide';

export const GUIDE_BAR_H = 112;
const ease = [0.22, 1, 0.36, 1] as const;
const CH_ICON: ReactNode[] = [<House size={22} />, <Building2 size={22} />];

/**
 * 기기별 튜토리얼 레이어 (기기 화면 위에 겹쳐요).
 * 흐름: 장 카드 → 기능 설명(화면은 잠깐 잠금) → “이제 자유롭게 눌러 보세요” → 아래 [다음]으로 다음 기기.
 * 속도(Intro.js·Shepherd·애플 ‘새로운 기능’ 안내 참고): [다음]을 누르면
 *   ① 설명 카드가 먼저 사라지고 ② 빛 테두리가 다음 기능으로 천천히 미끄러져 가고
 *   ③ 도착한 뒤 한 박자 쉬었다가 ④ 새 설명이 제목 → 본문 → 버튼 순서로 떠올라요.
 */
export function GuideLayer() {
  const g = useGuide();
  const nav = useNavigate();
  const loc = useLocation();
  const ch = CHAPTERS[g.chapter];
  const here = loc.pathname === ch.path;
  const step = !g.free ? STEPS[g.cur] : null;
  const list = chSteps(g.chapter);
  const pos = step ? list.findIndex(([, i]) => i === g.cur) : -1;

  // 장 카드: 기기에 처음 들어올 때 (날아 들어오는 영상이 끝난 뒤)
  const [card, setCard] = useState(false);
  // 설명이 남아 있으면 장 카드에서 ‘설명 보며 / 자유롭게’를 고르게 해요 (고를 때까지 기다려요)
  const [choose, setChoose] = useState(false);
  const shown = useRef<number>(-1);
  const freeRef = useRef(g.free); freeRef.current = g.free;
  useEffect(() => {
    if (!g.on || !here || shown.current === g.chapter) return;
    shown.current = g.chapter;
    let hide = 0;
    const show = () => { if (document.documentElement.dataset.intro === '1') { wait = window.setTimeout(show, 300); return; } const pick = !freeRef.current; setChoose(pick); setCard(true); if (!pick) hide = window.setTimeout(() => setCard(false), 2600); };
    let wait = window.setTimeout(show, 50);
    return () => { clearTimeout(wait); clearTimeout(hide); };
  }, [g.on, here, g.chapter]);

  // 짚을 곳 찾기 (가볍게 0.25초마다)
  const [rect, setRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!g.on || !here || !step) { setRect(null); return; }
    const find = () => {
      if (document.documentElement.dataset.intro === '1') { setRect(null); return; }
      const r = (document.querySelector(step.target) as HTMLElement | null)?.getBoundingClientRect();
      if (r && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight)
        setRect((p) => (p && Math.abs(p.x - r.x) < 1 && Math.abs(p.y - r.y) < 1 && Math.abs(p.width - r.width) < 1 && Math.abs(p.height - r.height) < 1 ? p : r));
    };
    find();
    const id = setInterval(find, 250);
    return () => clearInterval(id);
  }, [g.on, here, step]);

  // 한 박자 쉬기: 단계가 바뀌면 카드는 바로 숨기고, 테두리가 도착한 뒤(0.75초) + 쉼 후에 카드를 보여요
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!step || card) return;
    const id = setTimeout(() => setReady(true), 1100);
    return () => clearTimeout(id);
  }, [g.cur, card]); // eslint-disable-line react-hooks/exhaustive-deps

  // 설명이 다 끝나면 “이제 자유롭게” 알림 잠깐
  const [freeNote, setFreeNote] = useState(false);
  const wasTour = useRef(false);
  useEffect(() => {
    if (!g.on) return;
    if (!g.free) { wasTour.current = true; return; }
    if (!wasTour.current) return;
    wasTour.current = false;
    const t1 = setTimeout(() => setFreeNote(true), 500), t2 = setTimeout(() => setFreeNote(false), 3400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [g.on, g.free, g.chapter]);

  // 넘김 중엔 같은 단추를 두 번 못 누르게: 카드가 먼저 사라진 뒤 넘어가요
  const busy = useRef(false);
  const go = (fn: () => void) => { if (busy.current) return; busy.current = true; setReady(false); setTimeout(() => { fn(); busy.current = false; }, 260); };
  const next = () => step && go(() => markSeen(step.key));
  const prev = () => pos > 0 && go(() => unsee(list[pos - 1][0].key));

  if (!g.on) return null;
  const toNext = () => nav(enterChapter(g.chapter + 1));
  const restart = () => { shown.current = -1; nav(prepareStep(0)); };
  const tour = !!step && here && !card;

  return (
    <>
      {/* 설명하는 동안 화면을 잠가요 (눌러도 아무 일 없음) */}
      {tour && <div className="fixed inset-0 z-[58]" aria-hidden />}

      {/* 빛 테두리: 단계 사이를 미끄러지듯 이동 */}
      <AnimatePresence>
        {tour && rect && (
          <motion.div key="spot" data-guide-spot className="pointer-events-none fixed z-[60]"
            initial={{ opacity: 0, left: rect.x - 10, top: rect.y - 10, width: rect.width + 20, height: rect.height + 20 }}
            animate={{ opacity: 1, left: rect.x - 10, top: rect.y - 10, width: rect.width + 20, height: rect.height + 20 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.75, ease, opacity: { duration: 0.5 } }}>
            <span className="absolute inset-0 rounded-[28px] border-[3px] border-[#C9B8F5]" style={{ outline: '200vmax solid rgb(4 5 9 / 0.55)' }} />
            {ready && <span className="g-pulse absolute inset-0 rounded-[28px] border-[3px] border-[#C9B8F5]" />}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {tour && rect && ready && step && (
          <Tip key={g.cur} r={rect} step={step} pos={pos} count={list.length} onNext={next} onPrev={prev} onFree={() => go(() => skipChapter(g.chapter))} />
        )}
      </AnimatePresence>

      {/* 장 카드 */}
      <AnimatePresence>
        {card && (
          <motion.div key={g.chapter} onClick={() => !choose && setCard(false)} aria-label={choose ? undefined : '안내 닫기'} role={choose ? 'dialog' : 'button'}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#05060a]/95 text-white">
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease, delay: 0.1 }}
              className="num text-[18px] font-bold tracking-[0.2em] text-white/50">CHAPTER {g.chapter + 1} / {CHAPTERS.length}</motion.span>
            <motion.span initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7, ease, delay: 0.2 }}
              className="mt-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#C9B8F5] text-[#0E0F11] [&>svg]:h-11 [&>svg]:w-11">{CH_ICON[g.chapter]}</motion.span>
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease, delay: 0.3 }}
              className="mt-6 text-[44px] font-bold leading-tight">{ch.device}</motion.span>
            <motion.span initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease, delay: 0.42 }}
              className="mt-4 flex items-center gap-2 text-[20px] font-bold text-white/75">
              <Scope s={ch.scope} /> {ch.sub} <span className="num text-white/45">· 기능 {list.length}가지</span>
            </motion.span>
            {choose ? (
              <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease, delay: 0.6 }}
                className="mt-12 flex flex-wrap items-stretch justify-center gap-4">
                <ChoiceBtn primary icon={<BookOpen size={26} />} title="설명 보며 보기" sub={`기능 ${list.length}가지를 하나씩 알려 줘요`} onClick={() => setCard(false)} />
                <ChoiceBtn icon={<Hand size={26} />} title="자유롭게 보기" sub="설명 없이 바로 눌러 봐요" onClick={() => { skipChapter(g.chapter); setCard(false); }} />
              </motion.div>
            ) : (
              <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 2.5, ease: 'linear' }}
                className="mt-10 h-[3px] w-40 origin-left rounded-full bg-white/40" />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 설명이 끝나면: 이제 자유롭게 */}
      <AnimatePresence>
        {freeNote && here && (
          <motion.div key="free" initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.6, ease }}
            className="pointer-events-none fixed inset-x-0 top-[38%] z-[66] flex justify-center">
            <span className="flex items-center gap-3 rounded-full bg-white py-3 pl-3 pr-7 text-[22px] font-bold text-[#0E0F11] shadow-[0_18px_50px_rgb(0_0_0/0.45)]">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C9B8F5]"><Hand size={22} /></span>
              이제 자유롭게 눌러 보세요
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 자유롭게 보는 중: 잘 보이는 오른쪽 위에도 다음 단추 */}
      {g.free && here && !card && (
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.4 }}
          className="fixed right-4 top-4 z-[65] flex items-center gap-2">
          <span className="hidden rounded-full bg-[#11131c]/90 px-4 py-3 text-[15px] font-bold text-white/70 md:block">자유롭게 보는 중</span>
          {g.last ? (
            <Btn primary onClick={() => { setGuide(false); nav('/'); }} icon={<House size={18} />}>다 봤어요 · 홈으로</Btn>
          ) : (
            <button onClick={toNext} className="relative flex items-center gap-2 rounded-full bg-[#C9B8F5] px-6 py-3 text-[17px] font-bold text-[#0E0F11] transition active:scale-95">
              <span className="g-pulse absolute inset-0 rounded-full border-2 border-[#C9B8F5]" />
              다음 · {CHAPTERS[g.chapter + 1].short} <ArrowRight size={18} />
            </button>
          )}
        </motion.div>
      )}

      {/* 아래 바 */}
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease }}
        className="fixed inset-x-0 bottom-4 z-[65] flex justify-center px-4">
        <div className="flex w-full max-w-[1040px] items-center gap-5 rounded-[28px] border border-white/15 bg-[#11131c] px-5 py-3.5 text-white">
          <ol className="hidden shrink-0 items-center gap-2 md:flex" aria-label="시연 기기">
            {CHAPTERS.map((c, ci) => {
              const ok = ci < g.chapter || (ci === g.chapter && g.free), now = ci === g.chapter;
              return (
                <li key={c.device} className="flex items-center gap-2" aria-current={now ? 'step' : undefined}>
                  <span className={`num relative flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-bold transition-colors duration-500 ${ok ? 'bg-[#8FC7B1] text-[#07080d]' : now ? 'bg-[#C9B8F5] text-[#0E0F11]' : 'bg-white/10 text-white/55'}`}>
                    {ok ? <Check size={17} strokeWidth={3} /> : ci + 1}
                  </span>
                  {ci < CHAPTERS.length - 1 && <span className={`h-1.5 w-10 rounded-full ${ci < g.chapter ? 'bg-[#8FC7B1]' : 'bg-white/12'}`} />}
                </li>
              );
            })}
          </ol>

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-[15px] font-bold text-white/60"><Scope s={ch.scope} />{ch.device}
              {!g.free && <span className="num text-white/40">· 설명 {pos + 1}/{list.length}</span>}</p>
            <p className="truncate text-[22px] font-bold">
              {g.all ? '모든 기기를 둘러봤어요' : g.free ? <>자유롭게 눌러 보세요 <span className="text-white/45">· 다 보면 다음으로</span></> : step ? step.title : ''}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!here ? (
              <Btn primary onClick={() => nav(ch.path)} icon={<ArrowRight size={18} />}>{ch.short}로 이동</Btn>
            ) : !g.free ? (
              <Btn onClick={() => go(() => skipChapter(g.chapter))} icon={<ChevronsRight size={18} />}>설명 건너뛰기</Btn>
            ) : (
              <>
                <Btn onClick={() => replayChapter(g.chapter)} icon={<RotateCcw size={18} />}>설명 다시</Btn>
                {g.last ? (
                  <>
                    <Btn onClick={restart} icon={<RotateCcw size={18} />}>처음부터</Btn>
                    <Btn primary onClick={() => { setGuide(false); nav('/'); }} icon={<House size={18} />}>홈으로</Btn>
                  </>
                ) : (
                  <button onClick={toNext} className="relative flex items-center gap-2 rounded-full bg-[#C9B8F5] px-6 py-3 text-[17px] font-bold text-[#0E0F11] transition active:scale-95">
                    <span className="g-pulse absolute inset-0 rounded-full border-2 border-[#C9B8F5]" />
                    다음 · {CHAPTERS[g.chapter + 1].short} <ArrowRight size={18} />
                  </button>
                )}
              </>
            )}
            <button onClick={() => setGuide(false)} aria-label="안내 끄기" className="group relative flex h-11 w-11 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white">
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

/** 설명 카드: 위쪽 공간이 넉넉하면 위, 아니면 아래, 둘 다 좁으면 안쪽 위. 내용은 진행 점 → 제목 → 본문 → 버튼 순으로 떠올라요 */
const TIP_W = 380, TIP_H = 270;
function Tip({ r, step, pos, count, onNext, onPrev, onFree }: { r: DOMRect; step: Step; pos: number; count: number; onNext: () => void; onPrev: () => void; onFree: () => void }) {
  const side = r.top > TIP_H + 24 ? 'above' : innerHeight - r.bottom > TIP_H + 24 + GUIDE_BAR_H ? 'below' : 'inside';
  const cx = r.x + r.width / 2;
  const left = Math.min(Math.max(cx - TIP_W / 2, 12), innerWidth - TIP_W - 12);
  const arrow = Math.min(Math.max(cx - left, 24), TIP_W - 24);
  const vert = side === 'above' ? { bottom: innerHeight - r.y + 24 } : side === 'below' ? { top: r.bottom + 24 } : { top: r.y + 28 };
  const last = pos === count - 1;
  const item = (d: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease, delay: d } });
  return (
    <motion.div role="dialog" aria-label={step.title}
      initial={{ opacity: 0, y: side === 'above' ? 10 : -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.22 } }}
      transition={{ duration: 0.5, ease }}
      className="fixed z-[61] rounded-[22px] bg-white p-5 text-left text-[#0E0F11] shadow-[0_18px_50px_rgb(0_0_0/0.45)]" style={{ left, width: TIP_W, ...vert }}>
      {side !== 'inside' && <span className={`absolute h-3.5 w-3.5 -translate-x-1/2 rotate-45 bg-white ${side === 'above' ? '-bottom-1.5' : '-top-1.5'}`} style={{ left: arrow }} />}
      <motion.div {...item(0.05)} className="flex items-center gap-1.5">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${i === pos ? 'w-6 bg-[#6b55c9]' : i < pos ? 'w-1.5 bg-[#6b55c9]/50' : 'w-1.5 bg-[#0E0F11]/15'}`} />
        ))}
        <span className="num ml-auto text-[14px] font-bold text-[#0E0F11]/45">{pos + 1} / {count}</span>
      </motion.div>
      <motion.p {...item(0.15)} className="mt-3 text-[22px] font-bold leading-tight">{step.title}</motion.p>
      <motion.p {...item(0.3)} className="mt-2 text-[16px] leading-[1.6] text-[#0E0F11]/75">{step.desc}</motion.p>
      <motion.div {...item(0.5)} className="mt-4 flex items-center gap-2">
        {pos > 0 && (
          <button onClick={onPrev} aria-label="이전 설명" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0E0F11]/[0.08] transition active:scale-95"><ArrowLeft size={20} /></button>
        )}
        <button onClick={onNext} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0E0F11] py-3 text-[17px] font-bold text-white transition active:scale-[0.97]">
          {last ? <>둘러보기 시작 <Hand size={18} /></> : <>다음 <ArrowRight size={18} /></>}
        </button>
      </motion.div>
      {!last && (
        <motion.button {...item(0.6)} onClick={onFree} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-[15px] font-bold text-[#0E0F11]/55 transition hover:bg-[#0E0F11]/[0.05] hover:text-[#0E0F11]">
          <Hand size={16} /> 설명 그만 보고 자유롭게 보기
        </motion.button>
      )}
    </motion.div>
  );
}

function ChoiceBtn({ icon, title, sub, onClick, primary }: { icon: ReactNode; title: string; sub: string; onClick: () => void; primary?: boolean }) {
  return (
    <button onClick={onClick} className={`flex w-[280px] flex-col items-start gap-3 rounded-[26px] p-6 text-left transition hover:-translate-y-1 active:scale-[0.97] ${primary ? 'bg-[#C9B8F5] text-[#0E0F11]' : 'border border-white/25 bg-white/[0.06] text-white hover:bg-white/10'}`}>
      <span className={`flex h-12 w-12 items-center justify-center rounded-full ${primary ? 'bg-[#0E0F11] text-[#C9B8F5]' : 'bg-white/15'}`}>{icon}</span>
      <span className="text-[24px] font-bold leading-tight">{title}</span>
      <span className={`text-[16px] font-bold ${primary ? 'text-[#0E0F11]/65' : 'text-white/60'}`}>{sub}</span>
    </button>
  );
}
