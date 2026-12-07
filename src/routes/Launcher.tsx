import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BellRing, BookOpen, Building2, ChevronRight, EyeOff, Hand, Heart, House, Lock, Moon, Play, Users, Volume2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SaiMark, SaiWordmark } from '../components/SaiLogo';
import { FACADE_SRC } from '../components/FacadeStage';
import { UNIT_SRC } from '../components/UnitStage';
import { LIVING_SRC } from '../components/GlassIntercomHome';
import { chSteps, prepareStep, startFree } from '../lib/guide';

const ease = [0.22, 1, 0.36, 1] as const;
const rise = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease, delay: 0.2 + i * 0.07 },
});

/**
 * 사이 첫 화면 = 발표의 출발점.
 * 가운데 큰 버튼 = 홍보 영상 보기. 아래 카드 3장 = ① 인터폰 시연(쉿 신호부터 설명) ② 키오스크 시연 ③ 자유롭게 둘러보기(설명 없이).
 * 영상은 public/renders/sai_promo.mp4 — 새 버전(v11 등)이 나오면 같은 이름으로 덮어쓰면 돼요.
 */
const PROMO_SRC = `${import.meta.env.BASE_URL}renders/sai_promo.mp4`;
const KIOSK_FIRST = chSteps(1)[0][1];

export default function Launcher() {
  const nav = useNavigate();
  const [promo, setPromo] = useState(false);
  // 홈이 다 뜬 뒤 한가할 때 첫 걷기 영상을 미리 받아 둬요 → 인터폰 시연을 누르면 바로 재생
  useEffect(() => {
    const go = () => { const href = `${import.meta.env.BASE_URL}renders/home_walk.mp4`; if (document.head.querySelector(`link[data-prefetch="${href}"]`)) return; const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'video'; l.href = href; l.dataset.prefetch = href; document.head.appendChild(l); };
    const id = setTimeout(go, 1500);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="relative min-h-full overflow-hidden bg-[#07080d] text-white">
      <div className="pointer-events-none fixed inset-0">
        <img src={LIVING_SRC} alt="" aria-hidden decoding="async" className="h-full w-full object-cover" />
        <motion.div className="absolute inset-0 bg-[#07080d]" initial={{ opacity: 1 }} animate={{ opacity: 0.74 }} transition={{ duration: 1.4, ease }} />
        <div className="absolute inset-0 bg-[radial-gradient(110%_75%_at_50%_0%,transparent_20%,#07080d_88%)]" />
      </div>

      <div className="relative mx-auto flex min-h-full max-w-[1320px] flex-col px-5 pb-6 pt-6 md:min-h-screen md:px-10">
        <motion.nav {...rise(0)} className="flex items-center gap-4">
          <span className="flex items-center gap-2.5"><SaiMark size={34} animate={false} /><SaiWordmark size={26} /></span>
        </motion.nav>

        {/* 제목 + 홍보 영상 보기 */}
        <header className="relative mt-8 flex shrink-0 flex-col items-center text-center md:mt-5 min-[1440px]:pb-7">
          <motion.h1 {...rise(1)} className="text-[38px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[52px]">
            마주치지 않아도, <span className="text-[#C9B8F5] max-md:block">전해지고 보이게.</span>
          </motion.h1>
          <motion.p {...rise(2)} className="mt-3 text-[17px] text-white/70 md:text-[18px]">
            쿵 소리가 난 밤, 얼굴 붉히지 않고 마음이 전해지는 이야기예요.
          </motion.p>
          <motion.div {...rise(3)} className="mt-6 flex justify-center">
            <button onClick={() => setPromo(true)} data-sfx="open"
              className="group relative flex items-center gap-3 rounded-full bg-[#C9B8F5] py-4 pl-4 pr-8 text-[21px] font-bold text-[#0E0F11] transition hover:bg-[#D6C8FA] active:scale-[0.97]">
              <span className="g-pulse absolute inset-0 rounded-full border-2 border-[#C9B8F5]" />
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0E0F11] text-[#C9B8F5]"><Play size={20} fill="currentColor" /></span>
              홍보 영상 보기
            </button>
          </motion.div>
          {/* 웹툰(왼쪽) · 층간소음 유형 검사 QR(오른쪽): 넓은 화면은 제목 양옆, 좁으면 버튼 아래 나란히 */}
          <div className="mt-5 flex flex-wrap justify-center gap-3 min-[1440px]:contents">
            <motion.div {...rise(5)} className="min-[1440px]:absolute min-[1440px]:bottom-0 min-[1440px]:left-0">
              <WebtoonCard />
            </motion.div>
            <motion.div {...rise(5)} className="min-[1440px]:absolute min-[1440px]:bottom-0 min-[1440px]:right-0">
              <QuizQr />
            </motion.div>
          </div>
        </header>

        {/* 시연 카드 3장: 인터폰 · 키오스크 · 자유롭게 둘러보기 */}
        <section aria-label="시연" className="mt-7 md:mt-8 md:flex md:flex-1 md:flex-col md:justify-center">
          <ul className="grid gap-4 md:grid-cols-3">
            <DeviceCard n={0} scene={0} tone="#C9B8F5" icon={<Lock size={15} />} scope="개인" title="우리 집 인터폰" sub="쉿 신호까지 기능을 하나씩 설명해 드려요" cta="시연 시작"
              onClick={() => nav(prepareStep(0))} />
            <DeviceCard n={1} scene={3} tone="#8FC7B1" icon={<Users size={15} />} scope="공용" title="엘리베이터 키오스크" sub="배려시간과 창문 말풍선을 설명해 드려요" cta="시연 시작"
              onClick={() => nav(prepareStep(KIOSK_FIRST))} />
            <DeviceCard n={2} scene={4} tone="#F2C46D" icon={<Hand size={15} />} scope="설명 없이" title="자유롭게 둘러보기" sub="인터폰 → 키오스크를 마음대로 눌러 봐요" cta="둘러보기"
              onClick={() => nav(startFree())} />
          </ul>
        </section>

        {/* 약속 */}
        <motion.footer {...rise(9)} className="mt-5 flex shrink-0 flex-col gap-3 border-t border-white/10 pt-4 md:flex-row md:items-center md:justify-end">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-white/60">
            <li className="flex items-center gap-1.5"><EyeOff size={16} className="text-[#C9B8F5]" /><b className="text-white">익명</b> 호수가 안 보여요</li>
            <li className="flex items-center gap-1.5"><Volume2 size={16} className="text-[#C9B8F5]" /><b className="text-white">dB만</b> 소리는 저장 안 해요</li>
            <li className="flex items-center gap-1.5"><Heart size={16} className="text-[#C9B8F5]" /><b className="text-white">부드러운 말</b></li>
          </ul>
        </motion.footer>
      </div>

      <AnimatePresence>{promo && <PromoPlayer onClose={() => setPromo(false)} />}</AnimatePresence>
    </div>
  );
}

/** 홍보 영상 — 화면 가운데 크게, 소리 켜고 재생. Esc · 바깥 누르기 · 닫기 버튼으로 닫아요 */
function PromoPlayer({ onClose }: { onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="SAI 홍보 영상" onClick={onClose}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 md:p-10">
      <button ref={close} onClick={onClose} aria-label="영상 닫기"
        className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[16px] font-bold text-white transition hover:bg-white/20">
        <X size={18} /> 닫기
      </button>
      <motion.video src={PROMO_SRC} controls autoPlay playsInline preload="auto" onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ duration: 0.25, ease }}
        className="aspect-video max-h-full w-full max-w-[min(1600px,calc((100vh-80px)*16/9))] rounded-[16px] bg-black shadow-2xl" />
    </motion.div>
  );
}

/** 층간소음 유형 검사(성격유형검사처럼 10문항 · 4가지 유형) — 휴대폰으로 스캔하거나 눌러서 열어요 */
const QUIZ_URL = 'https://sai-quiz-eight.vercel.app/?from=qr';
function QuizQr() {
  return (
    <a href={QUIZ_URL} target="_blank" rel="noopener noreferrer" aria-label="층간소음 유형 검사 열기 (새 창)"
      className="group flex items-center gap-4 rounded-[24px] border border-white/15 bg-[#0f1119]/85 p-3 pr-5 text-left transition hover:border-[#C9B8F5]/60 hover:bg-[#151726]">
      <span className="shrink-0 rounded-[16px] bg-white p-1.5 transition group-hover:scale-[1.04]">
        <img src={`${import.meta.env.BASE_URL}brand/quiz_qr.png`} alt="층간소음 유형 검사 QR 코드" width={112} height={112} className="block h-[112px] w-[112px]" />
      </span>
      <span className="min-w-0">
        <span className="text-[14px] font-bold text-[#C9B8F5]">층간소음 유형 검사</span>
        <span className="mt-1 block text-[19px] font-bold leading-snug">나는 이웃에게<br />얼마나 조용한 사람일까?</span>
        <span className="num mt-2 flex items-center gap-1.5 text-[14px] text-white/55">10문항 · 약 2분 · 4가지 유형 <ArrowRight size={14} className="transition group-hover:translate-x-0.5" /></span>
      </span>
    </a>
  );
}

/** 사이 웹툰 들어가기 (#/webtoon) — 완성본 전에는 준비 중 화면 */
function WebtoonCard() {
  return (
    <Link to="/webtoon" data-sfx="open" aria-label="사이 웹툰 보기"
      className="group flex items-center gap-4 rounded-[24px] border border-white/15 bg-[#0f1119]/85 p-3 pr-5 text-left transition hover:border-[#C9B8F5]/60 hover:bg-[#151726]">
      <span className="flex h-[124px] w-[124px] shrink-0 items-center justify-center rounded-[16px] bg-[#C9B8F5]/15 text-[#C9B8F5] transition group-hover:scale-[1.04]">
        <BookOpen size={44} />
      </span>
      <span className="min-w-0">
        <span className="text-[14px] font-bold text-[#C9B8F5]">사이 웹툰</span>
        <span className="mt-1 block text-[19px] font-bold leading-snug">층간소음 이야기를<br />만화로 봐요</span>
        <span className="mt-2 flex items-center gap-1.5 text-[14px] text-white/55">눌러서 보기 <ArrowRight size={14} className="transition group-hover:translate-x-0.5" /></span>
      </span>
    </Link>
  );
}

function DeviceCard({ n, scene, tone, icon, scope, title, sub, cta, onClick }: { n: number; scene: number; tone: string; icon: ReactNode; scope: string; title: string; sub: string; cta: string; onClick: () => void }) {
  return (
    <motion.li {...rise(5 + n * 0.6)} className="min-h-0">
      <button onClick={onClick} data-sfx="open" aria-label={`${title} — ${sub}`}
        className="group relative flex h-full w-full flex-col overflow-hidden rounded-[26px] border border-white/12 bg-[#0f1119] text-left transition duration-300 hover:-translate-y-1 hover:border-white/30 active:scale-[0.98]">
        <div className="relative h-[150px] shrink-0 overflow-hidden md:h-[clamp(140px,27vh,300px)]"><Scene i={scene} live /></div>
        <div className="flex flex-1 items-end justify-between gap-3 p-4">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[14px] font-bold" style={{ color: tone }}>{icon}{scope}</span>
            <span className="mt-1 block text-[21px] font-bold leading-tight">{title}</span>
            <span className="mt-1.5 block text-[15px] text-white/60">{sub}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-[15px] font-bold text-[#0E0F11] transition group-hover:brightness-110" style={{ background: tone }}>
            {cta} <ChevronRight size={16} />
          </span>
        </div>
      </button>
    </motion.li>
  );
}

/** 단계마다 그 장면을 미리 보여 주는 작은 그림 (사진 + CSS 효과만, 가벼워요) */
function Scene({ i, live }: { i: number; live: boolean }) {
  const anim = live ? '' : '[&_.g-pop]:![animation:none] [&_.g-tap]:hidden [&_.g-ring]:hidden';
  if (i === 0) return (
    <div className={`absolute inset-0 ${anim}`}>
      <img src={UNIT_SRC} alt="" aria-hidden decoding="async" className="absolute -right-6 top-2 w-[125%] max-w-none opacity-45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0f1119] to-transparent" />
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-[20px] bg-[#C9B8F5] py-2.5 pl-2.5 pr-5 text-[#0E0F11]">
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#0E0F11] text-white">
          <BellRing size={22} />
          <span className="g-tap absolute inset-0 rounded-full bg-white/70" />
        </span>
        <span className="text-[16px] font-bold">쉿 신호</span>
      </div>
    </div>
  );
  if (i === 4) return (
    <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_45%,#2b2618,#0f1119_80%)]">
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-[18px] border border-white/15 bg-white/[0.06] text-[#C9B8F5]"><House size={28} /></span>
        <ArrowRight size={20} className="text-white/35" />
        <span className="flex h-16 w-16 items-center justify-center rounded-[18px] border border-white/15 bg-white/[0.06] text-[#8FC7B1]"><Building2 size={28} /></span>
      </div>
      <span className="g-tap absolute left-[58%] top-[58%] h-7 w-7 rounded-full bg-white/70" />
    </div>
  );
  return (
    <div className={`absolute inset-0 ${anim}`}>
      <img src={FACADE_SRC} alt="" aria-hidden decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0f1119] via-transparent to-transparent" />
      {[[18, 22, 0], [52, 40, 0.5], [26, 58, 1], [60, 72, 1.5]].map(([x, y, d]) => (
        <span key={`${x}-${y}`} className="g-pop absolute flex items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[14px] font-bold text-[#0E0F11]"
          style={{ left: `${x}%`, top: `${y}%`, ['--d' as string]: `${d}s` }}>
          <Moon size={12} className="text-[#8B6FE0]" />밤 10~11시
        </span>
      ))}
    </div>
  );
}
