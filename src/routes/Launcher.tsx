import { motion } from 'framer-motion';
import { ArrowRight, BellRing, BookOpen, Building2, Check, ChevronRight, EyeOff, Hand, Heart, House, Lock, Moon, Play, Sun, Sunrise, Users, Volume2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { SaiMark, SaiWordmark } from '../components/SaiLogo';
import { FACADE_SRC } from '../components/FacadeStage';
import { UNIT_SRC } from '../components/UnitStage';
import { LIVING_SRC } from '../components/GlassIntercomHome';
import { CHAPTERS, HIGHLIGHTS, STEPS, chSteps, prepareStep, startFree, useGuide } from '../lib/guide';

const ease = [0.22, 1, 0.36, 1] as const;
const rise = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease, delay: 0.2 + i * 0.07 },
});

/**
 * 사이 첫 화면 = 발표 시연의 출발점.
 * 처음 보는 사람(교수님)이 바로 알 수 있게: ① 큰 ‘시연 시작’ 하나 ② 4단계 이야기 줄(무엇을 · 어디서 · 무엇을 누르는지)
 * 단계 카드를 누르면 그 단계부터 시작해요. 기기 안에서는 누를 곳을 빛나는 링과 번호로 알려 줘요.
 */
export default function Launcher() {
  const nav = useNavigate();
  const g = useGuide();
  const started = g.on && (g.chapter > 0 || g.cur !== 0);
  const at = g.free ? chSteps(g.chapter).slice(-1)[0][1] : g.cur;
  const go = (k: number) => nav(prepareStep(k));
  // 지금 단계가 속한 이야기 카드 (카드 = 신호 · 윗집 알림 · 배려시간 · 말풍선)
  const curCard = g.on ? Math.max(0, HIGHLIGHTS.filter((h) => h <= at).length - 1) : -1;
  // 홈이 다 뜬 뒤 한가할 때 첫 걷기 영상을 미리 받아 둬요 → 시연 시작을 누르면 바로 재생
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
        <motion.nav {...rise(0)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2.5"><SaiMark size={34} animate={false} /><SaiWordmark size={26} /></span>
          <span className="hidden items-center gap-2 text-[15px] text-white/55 md:flex"><Hand size={16} /> 시연 시작을 누르면 기능을 하나씩 설명해 드려요</span>
        </motion.nav>

        {/* 제목 + 하나뿐인 시작 버튼 */}
        <header className="relative mt-8 flex shrink-0 flex-col items-center text-center md:mt-5">
          <motion.h1 {...rise(1)} className="text-[38px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[52px]">
            마주치지 않아도, <span className="text-[#C9B8F5] max-md:block">전해지고 보이게.</span>
          </motion.h1>
          <motion.p {...rise(2)} className="mt-3 text-[17px] text-white/70 md:text-[18px]">
            쿵 소리가 난 밤, 얼굴 붉히지 않고 마음이 전해지는 이야기예요.
          </motion.p>
          <motion.div {...rise(3)} className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button onClick={() => (started ? nav(CHAPTERS[g.chapter].path) : go(0))} data-sfx="open"
              className="group relative flex items-center gap-3 rounded-full bg-[#C9B8F5] py-4 pl-4 pr-8 text-[21px] font-bold text-[#0E0F11] transition hover:bg-[#D6C8FA] active:scale-[0.97]">
              <span className="g-pulse absolute inset-0 rounded-full border-2 border-[#C9B8F5]" />
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0E0F11] text-[#C9B8F5]"><Play size={20} fill="currentColor" /></span>
              {started ? `${CHAPTERS[g.chapter].short} 이어서 보기` : '시연 시작'}
            </button>
            {!started && (
              <button onClick={() => nav(startFree())} data-sfx="open"
                className="flex items-center gap-2.5 rounded-full border border-white/25 py-4 pl-5 pr-7 text-[19px] font-bold text-white transition hover:border-white/45 hover:bg-white/10 active:scale-[0.97]">
                <Hand size={20} /> 설명 없이 보기
              </button>
            )}
            {started && (
              <button onClick={() => go(0)} className="rounded-full px-5 py-4 text-[17px] font-bold text-white/70 transition hover:bg-white/10 hover:text-white">처음부터</button>
            )}
          </motion.div>
          <motion.p {...rise(3)} className="num mt-3 text-[15px] text-white/50">{CHAPTERS.length}장 · 기능 {STEPS.length}가지 · 인터폰 → 키오스크</motion.p>
          {/* 웹툰(왼쪽) · 층간소음 유형 검사 QR(오른쪽): 넓은 화면은 제목 양옆, 좁으면 시작 버튼 아래 나란히 */}
          <div className="mt-5 flex flex-wrap justify-center gap-3 min-[1440px]:contents">
            <motion.div {...rise(5)} className="min-[1440px]:absolute min-[1440px]:bottom-0 min-[1440px]:left-0">
              <WebtoonCard />
            </motion.div>
            <motion.div {...rise(5)} className="min-[1440px]:absolute min-[1440px]:bottom-0 min-[1440px]:right-0">
              <QuizQr />
            </motion.div>
          </div>
        </header>

        {/* 4단계 이야기 줄: 위에는 어느 기기인지(개인/공용), 아래는 단계 카드 */}
        <section aria-label="시연 순서" className="mt-7 md:mt-6 md:flex md:flex-1 md:flex-col md:justify-center">
          <motion.div {...rise(4)} className="hidden grid-cols-2 gap-6 md:grid">
            <Bracket icon={<Lock size={16} />} tone="#C9B8F5" title="우리 집 인터폰" sub="개인 · 우리 집만 봐요" />
            <Bracket icon={<Users size={16} />} tone="#8FC7B1" title="엘리베이터 키오스크" sub="공용 · 모두가 봐요" />
          </motion.div>
          <ol className="mt-3 grid gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch md:gap-2">
            {HIGHLIGHTS.map((h, i) => (
              <StepItem key={h} i={i} last={i === HIGHLIGHTS.length - 1} done={g.on && g.done[h]} now={g.on ? curCard === i : i === 0} onClick={() => go(i === 0 ? 0 : h)} />
            ))}
          </ol>
        </section>

        {/* 자유롭게 둘러보기 + 약속 */}
        <motion.footer {...rise(9)} className="mt-5 flex shrink-0 flex-col gap-3 border-t border-white/10 pt-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
            <span className="text-white/50">자유롭게 둘러보기</span>
            <Link to="/kiosk?frame=0" data-sfx="open" className="flex items-center gap-1.5 font-bold text-white/85 hover:text-white"><Building2 size={16} />키오스크 <ChevronRight size={15} className="text-white/40" /></Link>
            <Link to="/show/intercom/702?frame=0" data-sfx="open" className="flex items-center gap-1.5 font-bold text-white/85 hover:text-white"><House size={16} />인터폰 <ChevronRight size={15} className="text-white/40" /></Link>
          </div>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-white/60">
            <li className="flex items-center gap-1.5"><EyeOff size={16} className="text-[#C9B8F5]" /><b className="text-white">익명</b> 호수가 안 보여요</li>
            <li className="flex items-center gap-1.5"><Volume2 size={16} className="text-[#C9B8F5]" /><b className="text-white">dB만</b> 소리는 저장 안 해요</li>
            <li className="flex items-center gap-1.5"><Heart size={16} className="text-[#C9B8F5]" /><b className="text-white">부드러운 말</b></li>
          </ul>
        </motion.footer>
      </div>
    </div>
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

function Bracket({ icon, tone, title, sub }: { icon: ReactNode; tone: string; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex items-center gap-2 whitespace-nowrap text-[16px] font-bold" style={{ color: tone }}>{icon}{title}</span>
      <span className="whitespace-nowrap text-[14px] text-white/45">{sub}</span>
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${tone}66, transparent)` }} />
    </div>
  );
}

const ACTION: [ReactNode, string][] = [
  [<BellRing size={17} />, '인터폰 · 쉿 신호'],
  [<Heart size={17} />, '키오스크 · 배려시간'],
  [<Hand size={17} />, '키오스크 · 창문 말풍선'],
];

function StepItem({ i, last, done, now, onClick }: { i: number; last: boolean; done: boolean; now: boolean; onClick: () => void }) {
  const s = STEPS[HIGHLIGHTS[i]];
  return (
    <>
      <motion.li {...rise(5 + i * 0.6)} className="min-h-0">
        <button onClick={onClick} data-sfx="open" aria-label={`${i + 1}단계 ${s.title}부터 보기`}
          className={`group relative flex h-full w-full flex-col overflow-hidden rounded-[26px] border text-left transition duration-300 hover:-translate-y-1 active:scale-[0.98] ${now ? 'border-[#C9B8F5]/70 bg-[#151726]' : 'border-white/12 bg-[#0f1119] hover:border-white/25'}`}>
          <div className="relative h-[150px] shrink-0 overflow-hidden md:h-[clamp(140px,27vh,300px)]"><Scene i={[0, 2, 3][i]} live={now} /></div>
          <div className="flex items-start gap-3 p-4">
            <span className={`num flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[16px] font-bold ${done ? 'bg-[#8FC7B1] text-[#07080d]' : now ? 'bg-[#C9B8F5] text-[#0E0F11]' : 'bg-white/10 text-white/70'}`}>
              {done ? <Check size={17} strokeWidth={3} /> : i + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-[19px] font-bold leading-tight">{s.title}</span>
              <span className="mt-1.5 flex items-center gap-1.5 text-[15px] font-bold text-white/60">{ACTION[i][0]}{ACTION[i][1]}</span>
            </span>
          </div>
          {now && !done && <span className="absolute right-3 top-3 rounded-full bg-[#C9B8F5] px-3 py-1 text-[14px] font-bold text-[#0E0F11]">여기부터</span>}
        </button>
      </motion.li>
      {!last && (
        <li aria-hidden className="hidden items-center justify-center md:flex">
          <ArrowRight size={18} className="text-white/30" />
        </li>
      )}
    </>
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
  if (i === 1) return (
    <div className={`absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_50%,#2a2346,#0f1119_80%)] ${anim}`}>
      <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2">
        <span className="g-ring absolute inset-0 rounded-full border-[3px] border-[#C9B8F5]" />
        <span className="g-ring absolute inset-0 rounded-full border-[3px] border-[#C9B8F5]" style={{ ['--d' as string]: '1.1s' }} />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[#C9B8F5] text-[#0E0F11]"><BellRing size={28} /></span>
      </div>
      <span className="absolute left-3 top-3 flex items-center gap-1.5 text-[14px] font-bold text-white/60"><EyeOff size={14} />익명 · 윗집</span>
    </div>
  );
  if (i === 2) return (
    <div className={`absolute inset-0 flex flex-col justify-center gap-2 bg-[#12141d] px-4 ${anim}`}>
      {([[<Moon size={16} />, '밤 10~11시', 9, true], [<Sun size={16} />, '오후 2~3시', 4, false], [<Sunrise size={16} />, '아침 7시 전', 6, false]] as const).map(([ic, l, n, on]) => (
        <div key={l} className={`relative flex items-center gap-2.5 rounded-[12px] border px-3 py-2 text-[14px] font-bold ${on ? 'border-[#8FC7B1]/70 bg-[#8FC7B1]/12' : 'border-white/10 bg-white/[0.04] text-white/60'}`}>
          <span className={on ? 'text-[#C9B8F5]' : ''}>{ic}</span>{l}
          <span className="num ml-auto flex items-center gap-1 text-[#8FC7B1]"><Users size={13} />{n}</span>
          {on && <span className="g-tap absolute left-[40%] top-1/2 -mt-3 h-6 w-6 rounded-full bg-white/70" />}
        </div>
      ))}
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
