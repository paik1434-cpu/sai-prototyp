import { motion } from 'framer-motion';
import { ArrowRight, BedDouble, BellRing, Building2, Check, ClipboardList, EyeOff, Heart, House, Layers, Lock, MessageCircleQuestion, MessagesSquare, Moon, RotateCcw, Users, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useSai } from '../store/useSaiStore';
import { SaiMark } from '../components/SaiLogo';
import { FACADE_SRC } from '../components/FacadeStage';
import { UNIT_SRC } from '../components/UnitStage';
import { LIVING_SRC, PINK } from '../components/GlassIntercomHome';

const ease = [0.22, 1, 0.36, 1] as const;
/** 가벼운 등장: 투명도 + 짧은 위치 이동만 (transform·opacity 만 써서 저사양에서도 부드러워요) */
const rise = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease, delay: 0.35 + i * 0.06 },
});

/**
 * 사이 서비스 첫 화면.
 * 발표에서 “우리 서비스의 화면”을 소개하는 입구예요: 두 기기(엘리베이터 키오스크 · 우리 집 인터폰)와
 * 서비스가 이어지는 흐름, 지키는 약속을 한눈에 보여 줘요.
 */
export default function Launcher() {
  const reset = useSai((s) => s.reset);
  const sent = useSai((s) => s.signals.find((x) => x.to === '802'));
  const joined = useSai((s) => s.careTimes.some((x) => x.joinedBy.includes('702')));
  // 홍보 영상과 같은 순서: 아랫집 신호 → 윗집 월패드 알림 → 키오스크 배려시간 → 창문마다 말풍선
  const flow = [
    [<BellRing size={16} />, '신호', '/intercom/702', !!sent],
    [<House size={16} />, '윗집 알림', '/intercom/802', !!sent?.seen],
    [<Moon size={16} />, '배려시간', '/kiosk?sheet=care', joined],
    [<MessagesSquare size={16} />, '창문 말풍선', '/kiosk', joined],
  ] as const;

  return (
    <div className="relative min-h-full overflow-hidden bg-[#07080d] text-white">
      {/* 배경: 블렌더 거실 렌더 한 장 (움직임 없음, 어둠 막 투명도만 한 번 변해요) */}
      <div className="pointer-events-none fixed inset-0">
        <img src={LIVING_SRC} alt="" aria-hidden decoding="async" className="h-full w-full object-cover" />
        <motion.div className="absolute inset-0 bg-[#07080d]" initial={{ opacity: 1 }} animate={{ opacity: 0.62 }} transition={{ duration: 1.4, ease }} />
        <div className="absolute inset-0 bg-[radial-gradient(110%_75%_at_50%_0%,transparent_25%,#07080d_92%)]" />
      </div>

      <div className="relative mx-auto flex min-h-full max-w-[1320px] flex-col px-5 pb-8 pt-6 md:h-screen md:min-h-[700px] md:px-10 md:pb-6">
        {/* 위쪽 바 */}
        <motion.nav {...rise(0)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2.5 text-[20px] font-bold"><SaiMark size={34} animate={false} /> 사이</span>
          <div className="glass flex items-center gap-1 rounded-full border border-white/15 p-1.5 text-[15px] font-bold">
            <NavLink to="/show/kiosk?frame=0" icon={<Building2 size={16} />}>엘리베이터 키오스크</NavLink>
            <NavLink to="/show/intercom/702?frame=0" icon={<House size={16} />}>우리 집 인터폰</NavLink>
          </div>
        </motion.nav>

        {/* 제목 */}
        <header className="mt-8 shrink-0 text-center md:mt-6">
          <motion.p {...rise(1)} className="text-[15px] font-bold tracking-[0.18em] text-[#C9B8F5]">층간소음 소통 서비스</motion.p>
          <motion.h1 {...rise(2)} className="mt-3 text-[44px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[60px]">
            마주치지 않아도,
            <span className="block bg-clip-text text-transparent" style={{ backgroundImage: PINK }}>전해지고 보이게.</span>
          </motion.h1>
          <motion.p {...rise(3)} className="mx-auto mt-3 max-w-[600px] text-[17px] leading-relaxed text-white/72 md:text-[18px]">
            소리는 크기(dB)로만 보여 주고, 마음은 부드러운 말로 전해요.<br className="hidden md:block" /> 얼굴을 마주하지 않아도 서로를 이해할 수 있어요.
          </motion.p>
        </header>

        {/* 두 기기 + 지금 소리 + 흐름 */}
        <div className="mt-8 grid gap-4 md:mt-7 md:min-h-0 md:flex-1 md:grid-cols-12 md:grid-rows-[minmax(0,0.68fr)_minmax(0,1.32fr)]">
          <DeviceCard i={4} to="/show/kiosk?frame=0" className="md:col-span-5 md:row-span-2"
            tag={<><Users size={15} /> 공용 · 모두가 봐요</>} title="엘리베이터 키오스크" feats={[[<Building2 size={18} />, '우리 동'], [<Layers size={18} />, '층 평균'], [<MessageCircleQuestion size={18} />, '사이포스트'], [<Moon size={18} />, '배려시간']]}
            cta="키오스크 둘러보기">
            <img src={FACADE_SRC} alt="" aria-hidden decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_32%] transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
          </DeviceCard>

          <DeviceCard i={5} to="/show/intercom/702?frame=0" className="md:col-span-4 md:row-span-2"
            tag={<><Lock size={15} /> 개인 · 우리 집만</>} title="우리 집 인터폰" feats={[[<BedDouble size={18} />, '방별 dB'], [<BellRing size={18} />, '신호'], [<ClipboardList size={18} />, '민원'], [<Heart size={18} />, '답장']]}
            cta="인터폰 둘러보기">
            <img src={UNIT_SRC} alt="" aria-hidden decoding="async" className="absolute -right-8 top-12 w-[122%] max-w-none transition-transform duration-700 ease-out group-hover:-translate-y-1.5" />
          </DeviceCard>

          {/* 공용 vs 개인 — 무엇이 어디에 보이는지 아이콘으로 비교 */}
          <motion.div {...rise(6)} className="flex min-h-0 flex-col justify-center gap-1.5 rounded-[32px] border border-white/12 bg-[#11131c]/80 px-4 py-3 md:col-span-3">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 text-center text-[13px] font-bold text-white/55">
              <span className="flex items-center justify-center gap-1"><Users size={14} />키오스크</span><span /><span className="flex items-center justify-center gap-1"><Lock size={14} />인터폰</span>
            </div>
            {([[<Layers size={18} />, '층 평균', <BedDouble size={18} />, '방별', 'dB'], [<MessageCircleQuestion size={18} />, '함께 묻기', <ClipboardList size={18} />, '민원', '말'], [<Moon size={18} />, '배려시간', <BellRing size={18} />, '신호', '배려']] as const).map(([a, al, b, bl, mid]) => (
              <div key={mid} className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-2">
                <span className="flex items-center justify-center gap-1.5 rounded-full bg-[#8FC7B1]/12 py-1.5 text-[14px] font-bold text-[#8FC7B1]">{a}{al}</span>
                <span className="text-[12px] text-white/40">{mid}</span>
                <span className="flex items-center justify-center gap-1.5 rounded-full bg-[#C9B8F5]/14 py-1.5 text-[14px] font-bold text-[#C9B8F5]">{b}{bl}</span>
              </div>
            ))}
          </motion.div>

          {/* 서비스 흐름 */}
          <motion.div {...rise(7)} className="flex min-h-0 flex-col rounded-[32px] border border-white/12 bg-[#11131c]/80 px-5 py-4 md:col-span-3">
            <div className="flex items-center justify-between">
              <p className="text-[18px] font-bold">이렇게 이어져요</p>
              <button onClick={reset} data-sfx="back" aria-label="처음 상태로" title="처음 상태로"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white active:scale-90"><RotateCcw size={15} /></button>
            </div>
            <ol className="mt-1.5 flex min-h-0 flex-1 flex-col justify-between">
              {flow.map(([ic, t, to, ok], k) => (
                <li key={t}>
                  <Link to={to} data-sfx="open" className="flex items-center gap-3 rounded-[14px] px-1.5 py-1 transition hover:bg-white/[0.06] active:scale-[0.98]">
                    <span className={`num flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${ok ? 'bg-[#8FC7B1] text-[#07080d]' : 'bg-white/10 text-white/65'}`}>
                      {ok ? <Check size={14} strokeWidth={3} /> : k + 1}
                    </span>
                    <span className="flex items-center gap-2 text-[15px] font-bold"><span className="text-white/60">{ic}</span>{t}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </motion.div>
        </div>

        {/* 지키는 약속 */}
        <motion.ul {...rise(8)} className="mt-4 grid shrink-0 gap-3 md:grid-cols-3">
          <Promise icon={<EyeOff size={20} />} title="익명" desc="받는 집엔 보낸 호수가 안 보여요" />
          <Promise icon={<Volume2 size={20} />} title="dB만" desc="소리는 저장하지 않아요" />
          <Promise icon={<Heart size={20} />} title="부드러운 말" desc="보내기 전에 말을 다듬어요" />
        </motion.ul>
      </div>
    </div>
  );
}

function NavLink({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link to={to} data-sfx="open" className="flex items-center gap-1.5 rounded-full px-4 py-2 text-white/80 transition hover:bg-white/12 hover:text-white active:scale-95">
      {icon}<span className="hidden sm:inline">{children}</span>
    </Link>
  );
}

function DeviceCard({ i, to, className = '', tag, title, feats, cta, children }: {
  i: number; to: string; className?: string; tag: ReactNode; title: string; feats: readonly (readonly [ReactNode, string])[]; cta: string; children: ReactNode;
}) {
  return (
    <motion.div {...rise(i)} className={`group relative min-h-[340px] overflow-hidden md:min-h-0 rounded-[32px] border border-white/12 bg-[#0d0f17] ${className}`}>
      {children}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080d] via-[#07080d]/35 to-transparent" />
      <span className="absolute left-5 top-5 flex items-center gap-1.5 rounded-full border border-white/15 bg-[#07080d]/70 px-3.5 py-1.5 text-[14px] font-bold text-white/85">{tag}</span>
      <div className="absolute inset-x-6 bottom-6">
        <p className="text-[28px] font-bold leading-tight">{title}</p>
        <div className="mt-2.5 flex flex-wrap gap-2">{feats.map(([ic, l]) => <span key={l} className="flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[14px] font-bold text-white/90">{ic}{l}</span>)}</div>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[15px] font-bold text-[#0E0F11] transition group-hover:gap-2.5">
          {cta} <ArrowRight size={16} />
        </span>
      </div>
      {/* 카드 전체를 누를 수 있어요 */}
      <Link to={to} data-sfx="open" aria-label={cta} className="absolute inset-0 z-10 rounded-[32px] outline-none transition active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#C9B8F5]" />
    </motion.div>
  );
}

function Promise({ icon, title, desc }: { icon: ReactNode; title: string; desc: string }) {
  return (
    <li className="flex items-start gap-3.5 rounded-[24px] border border-white/10 bg-[#11131c]/70 px-5 py-3">
      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C9B8F5]/15 text-[#C9B8F5]">{icon}</span>
      <span><b className="block text-[16px]">{title}</b><span className="text-[14px] leading-relaxed text-white/60 [@media(max-height:820px)]:hidden">{desc}</span></span>
    </li>
  );
}
