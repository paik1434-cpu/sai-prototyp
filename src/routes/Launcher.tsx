import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight, Building2, Check, RotateCcw, Tablet } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useComplaint, useSai } from '../store/useSaiStore';
import { stepIndex } from '../components/StepTracker';
import { DbGauge } from '../components/DbGauge';
import { SaiMark } from '../components/SaiLogo';
import { FACADE_SRC } from '../components/FacadeStage';
import { UNIT_SRC } from '../components/UnitStage';
import { LIVING_SRC, PINK } from '../components/GlassIntercomHome';

const href = (p: string) => `${location.pathname}#${p}`;
const ease = [0.22, 1, 0.36, 1] as const;
/** 유리 타일이 차례로 떠오르는 등장 */
const rise = (i: number) => ({
  initial: { opacity: 0, y: 50, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 1.1, ease, delay: 1.1 + i * 0.09 },
});

export default function Launcher() {
  const reset = useSai((s) => s.reset);
  const c = useComplaint();
  const i = c ? stepIndex(c.step) : -1;
  const steps = [
    ['신고', '/intercom/702?tab=complaint&report=1', '702 인터폰에서 밤 · 발걸음 · 위층으로 익명 접수', i >= 0],
    ['확인', '/intercom/802', '관리사무소가 확인하고 위층 802로 전달', i >= 2],
    ['답장', '/intercom/802', '802 인터폰에서 ‘조심할게요’', c?.step === 'replied' || c?.step === 'closed'],
    ['확인', '/intercom/702', '702 인터폰에 답장 카드가 도착', !!c?.acknowledged],
  ] as const;

  // 마우스를 따라 배경과 유리가 살짝 기울어요(시차)
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 }), sy = useSpring(my, { stiffness: 60, damping: 20 });
  const bgX = useTransform(sx, (v) => v * -24), bgY = useTransform(sy, (v) => v * -16);
  const tiltX = useTransform(sy, (v) => v * -2.5), tiltY = useTransform(sx, (v) => v * 3);

  return (
    <div className="relative min-h-full overflow-hidden bg-[#07080d] text-white"
      onPointerMove={(e) => { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); }}>
      {/* 블렌더 거실 렌더: 천천히 다가가는 카메라 */}
      <motion.div className="pointer-events-none fixed inset-[-4%]" style={{ x: bgX, y: bgY }}>
        {/* 흐림은 고정값(한 번만 그림), 움직임은 transform만 — 밝기 변화는 위의 검은 막 투명도로 */}
        <motion.img src={LIVING_SRC} alt="" aria-hidden className="h-full w-full object-cover blur-[3px] will-change-transform"
          initial={{ scale: 1.35 }} animate={{ scale: 1.05 }} transition={{ duration: 3.2, ease }} />
        <motion.div className="absolute inset-0 bg-[#07080d]" initial={{ opacity: 0.85 }} animate={{ opacity: 0.3 }} transition={{ duration: 3.2, ease }} />
      </motion.div>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,transparent_30%,#07080d_95%)]" />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#07080d]/30 via-transparent to-[#07080d]/80" />

      {/* 여는 장면: 로고 → 제목 */}
      <motion.div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#07080d]"
        initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.9, duration: 0.8, ease }}>
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease }}>
          <SaiMark size={120} />
        </motion.div>
      </motion.div>

      <div className="relative mx-auto max-w-[1360px] px-5 pb-16 pt-8 md:px-10" style={{ perspective: 1600 }}>
        {/* 위쪽 알약 내비 */}
        <motion.nav {...rise(0)} className="glass mx-auto flex w-fit flex-wrap items-center justify-center gap-1 rounded-full border border-white/20 p-1.5 text-[15px] font-bold">
          <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[#0E0F11]"><SaiMark size={22} animate={false} /> 사이 SAI</span>
          {[['키오스크', '/kiosk'], ['702 아랫집', '/intercom/702'], ['802 위층', '/intercom/802'], ['703 옆집', '/intercom/703']].map(([t, p]) => (
            <Link key={p} to={p} data-sfx="open" className="rounded-full px-4 py-2 text-white/80 transition hover:bg-white/15 hover:text-white">{t}</Link>
          ))}
        </motion.nav>

        {/* 제목 */}
        <header className="mt-14 text-center md:mt-20">
          <motion.p {...rise(1)} className="text-[16px] font-bold tracking-[0.2em] text-white/60">4조 UX 프로토타입 · 층간소음 소통 서비스</motion.p>
          <h1 className="mt-4 text-[46px] font-bold leading-[1.08] md:text-[84px]">
            {['마주치지 않아도,'].map((w) => (
              <motion.span key={w} className="block" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease, delay: 1.0 }}>{w}</motion.span>
            ))}
            <motion.span className="sheen block bg-clip-text text-transparent" style={{ backgroundImage: PINK }}
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease, delay: 1.2 }}>전해지고 보이게.</motion.span>
          </h1>
          <motion.p {...rise(3)} className="mx-auto mt-5 max-w-[620px] text-[17px] leading-relaxed text-white/70 md:text-[19px]">
            소리의 크기(dB)만 남기고, 마음은 인터폰으로 전해요. 기기마다 새 탭으로 열면 상태가 실시간으로 이어져요.
          </motion.p>
        </header>

        {/* 큰 유리 패널 */}
        <motion.section {...rise(4)} style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' }}
          className="glass sweep relative mt-14 overflow-hidden rounded-[44px] border border-white/25 p-4 shadow-[0_60px_120px_-30px_rgba(0,0,0,0.8)] [backdrop-filter:blur(40px)_saturate(180%)] md:p-5">
          <div className="grid gap-4 md:grid-cols-12 md:grid-rows-[300px_300px]">
            {/* 키오스크 */}
            <Tile i={5} to="/show/kiosk?frame=0" className="md:col-span-5 md:row-span-2">
              <motion.img src={FACADE_SRC} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover object-[50%_35%] transition-transform duration-[1.6s] ease-out group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07080d] via-[#07080d]/30 to-transparent" />
              <Badge icon={<Building2 size={18} />} text="공용 · 1080 × 1620" />
              <div className="absolute inset-x-6 bottom-6">
                <p className="text-[30px] font-bold leading-tight">1F 엘리베이터 키오스크</p>
                <p className="mt-2 text-[16px] text-white/70">우리 동 소리 커뮤니티 · 층별 오늘 데시벨 · 사이포스트 · 배려시간</p>
                <Open to="/show/kiosk?frame=0" />
              </div>
            </Tile>

            {/* 인터폰 702 */}
            <Tile i={6} to="/show/intercom/702?frame=0" className="md:col-span-4">
              <img src={UNIT_SRC} alt="" aria-hidden className="absolute -right-10 top-4 w-[118%] max-w-none opacity-90 drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)] transition-transform duration-[1.6s] ease-out group-hover:-translate-y-2 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07080d]/90 via-[#07080d]/20 to-transparent" />
              <Badge icon={<Tablet size={18} />} text="개인 · 1304 × 947" />
              <div className="absolute inset-x-6 bottom-6">
                <p className="text-[26px] font-bold leading-tight">우리 집 인터폰 · 702</p>
                <p className="mt-1 text-[16px] text-white/70">거실을 지나 인터폰 화면 속으로 들어가요</p>
              </div>
            </Tile>

            {/* 게이지 */}
            <motion.div {...rise(7)} className="spot relative flex flex-col items-center justify-center overflow-hidden rounded-[32px] border border-white/15 bg-white/[0.06] md:col-span-3">
              <DbGauge db={47} size={210} label="지금 702 거실" />
            </motion.div>

            {/* 위층 · 옆집 */}
            <Tile i={8} to="/intercom/802" className="md:col-span-2 shine" plain>
              <div className="flex h-full flex-col justify-between p-6">
                <p className="text-[16px] font-bold text-white/60">위층</p>
                <div><p className="num text-[44px] font-bold leading-none">802</p><p className="mt-2 text-[15px] text-white/70">전해진 마음을 받고 답해요</p></div>
              </div>
            </Tile>
            <Tile i={9} to="/intercom/703" className="md:col-span-2" plain>
              <div className="flex h-full flex-col justify-between p-6">
                <p className="text-[16px] font-bold text-white/60">옆집</p>
                <div><p className="num text-[44px] font-bold leading-none">703</p><p className="mt-2 text-[15px] text-white/70">벽 너머 소리도 함께 봐요</p></div>
              </div>
            </Tile>

            {/* 시연 순서 */}
            <motion.div {...rise(10)} className="spot relative flex flex-col overflow-hidden rounded-[32px] border border-white/15 bg-white/[0.06] p-6 md:col-span-3">
              <div className="flex items-center justify-between">
                <p className="text-[18px] font-bold">시연 순서</p>
                <button onClick={reset} data-sfx="back" className="flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[14px] font-bold hover:bg-white/10"><RotateCcw size={14} /> 처음부터</button>
              </div>
              <ol className="mt-3 flex flex-1 flex-col justify-between gap-1.5">
                {steps.map(([t, to, d, ok], k) => (
                  <li key={k}>
                    <a href={href(to)} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-[14px] px-1 py-1 hover:bg-white/5">
                      <span className={`num flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${ok ? 'bg-[#8FC7B1] text-[#07080d]' : 'bg-white/10 text-white/60'}`}>{ok ? <Check size={14} strokeWidth={3} /> : k + 1}</span>
                      <span className="min-w-0"><b className="text-[15px]">{t}</b> <span className="text-[14px] text-white/60">{d}</span></span>
                    </a>
                  </li>
                ))}
              </ol>
            </motion.div>
          </div>
        </motion.section>

        <motion.p {...rise(11)} className="mt-6 text-center text-[14px] text-white/50">
          판넬용 캡처는 주소 뒤에 <code className="text-[#C9B8F5]">?frame=0</code> · 효과음 끄기 <code className="text-[#C9B8F5]">?sound=0</code>
        </motion.p>
      </div>
    </div>
  );
}

function Tile({ i, to, className = '', plain, children }: { i: number; to: string; className?: string; plain?: boolean; children: ReactNode }) {
  return (
    <motion.div {...rise(i)} whileHover={{ y: -6 }} whileTap={{ scale: 0.97 }} className={`group spot relative min-h-[260px] overflow-hidden rounded-[32px] border border-white/15 ${plain ? 'bg-white/[0.06]' : 'bg-black/30'} ${className}`}>
      <Link to={to} data-sfx="open" className="absolute inset-0 z-10" aria-label="열기" />
      {children}
    </motion.div>
  );
}

function Badge({ icon, text }: { icon: ReactNode; text: string }) {
  return <span className="glass absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-2 text-[14px] font-bold">{icon}{text}</span>;
}

function Open({ to }: { to: string }) {
  return (
    <a href={href(to)} target="_blank" rel="noreferrer" className="relative z-20 mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[15px] font-bold text-[#0E0F11]">
      새 탭으로 열기 <ArrowUpRight size={16} />
    </a>
  );
}
