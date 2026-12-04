import { ArrowUpRight, Building2, Check, ClipboardList, MonitorSmartphone, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useComplaint, useSai } from '../store/useSaiStore';
import { stepIndex } from '../components/StepTracker';
import type { ReactNode } from 'react';

const href = (p: string) => `${location.pathname}#${p}`;

export default function Launcher() {
  const reset = useSai((s) => s.reset);
  const c = useComplaint();
  const i = c ? stepIndex(c.step) : -1;
  const steps = [
    ['신고', '/panel', '1F 패널에서 밤 · 발걸음 · 위층으로 익명 접수', i >= 0],
    ['확인', '/office', '관리사무소가 확인하고 대상 세대 802를 지정', i >= 1],
    ['전달', '/office', '‘위층 인터폰으로 전달’ → 802 인터폰에 도착', i >= 2],
    ['답장', '/intercom/802', '802 인터폰에서 ‘조심할게요’', c?.step === 'replied' || c?.step === 'closed'],
    ['확인', '/intercom/702', '702 인터폰 트래커가 답변 단계, 답장 카드', !!c?.acknowledged],
    ['연결', '/office', '답이 없으면 ‘시간 건너뛰기’ → 상담 · 조정 안내', c?.step === 'escalate'],
  ] as const;
  return (
    <div className="stage-dark min-h-full px-6 py-12 text-white md:px-16">
      <div className="mx-auto max-w-[1200px]">
        <p className="text-[16px] font-bold text-sage">사이 SAI · 4조 UX 프로토타입</p>
        <h1 className="mt-2 text-[44px] font-bold leading-tight md:text-[56px]">마주치지 않아도,<br /><span className="brand-grad bg-clip-text text-transparent">전해지고 보이게.</span></h1>
        <p className="mt-4 max-w-[640px] text-[18px] text-sub">기기마다 새 탭으로 열어 두면 상태가 실시간으로 이어져요. 1F 패널에서 신고하면 관리사무소, 위층 인터폰, 아랫집 인터폰 순서로 전해져요.</p>

        <Link to="/demo" className="mt-8 inline-flex items-center gap-2 rounded-full bg-sage px-6 py-3 text-[18px] font-bold text-sage-dark">한 화면에서 시연하기 <ArrowUpRight size={20} /></Link>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Device to="/panel" icon={<Building2 />} title="1F 엘리베이터 홀 패널" size="448 × 668" desc="공용: 신고 · 조회 · 소리 지도 · 사이포스트 · 배려시간" tint="from-[#D3E9DD] to-[#A9D3C1]" />
          <Device to="/intercom/702" icon={<Tablet />} title="702호 인터폰 · 아랫집" size="1304 × 947" desc="개인: 민원 진행 · 배려 답장 · 우리 집 소리 지도" tint="from-[#DCCFF9] to-[#C9B8F5]" />
          <Device to="/intercom/802" icon={<Tablet />} title="802호 인터폰 · 위층" size="1304 × 947" desc="개인: 받은 내용 · 배려 답장 · 내 소리 dB" tint="from-[#F8D9A8] to-[#F6C7A9]" />
          <Device to="/intercom/703" icon={<Tablet />} title="703호 인터폰 · 옆집" size="1304 × 947" desc="개인: 사이포스트 · 소리 방향" tint="from-[#DCCFF9] to-[#C9B8F5]" />
          <Device to="/app" icon={<Smartphone />} title="사이 앱" size="390 × 844" desc="밖에서도 신고 · 진행 · 알림" tint="from-[#C9B8F5] to-[#F7B98F]" />
          <Device to="/office" icon={<MonitorSmartphone />} title="관리사무소 대시보드" size="1440 × 900" desc="접수 확인 → 위층에 전달" tint="from-[#E7E1D8] to-[#FBF8F4]" />
        </div>

        <section className="mt-10 rounded-[28px] border border-line bg-card p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="flex items-center gap-2 text-[24px] font-bold"><ClipboardList className="text-sage" /> 시연 시나리오 <span className="num text-[16px] text-sub">{c?.id}</span></h2>
            <button onClick={reset} className="flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-[16px] font-bold hover:bg-well"><RotateCcw size={18} /> 시나리오 초기화</button>
          </div>
          <ol className="mt-5 grid gap-3 md:grid-cols-3">
            {steps.map(([t, to, d, ok], k) => (
              <li key={k}>
                <a href={href(to)} target="_blank" rel="noreferrer" className={`flex h-full gap-3 rounded-[20px] border p-4 ${ok ? 'border-sage-mid bg-sage/10' : 'border-line bg-well'}`}>
                  <span className={`num flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${ok ? 'bg-sage text-screen' : 'bg-card text-sub'}`}>{ok ? <Check size={16} strokeWidth={3} /> : k + 1}</span>
                  <span><b className="block text-[17px]">{t}</b><span className="text-[15px] text-sub">{d}</span></span>
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[14px] text-sub">판넬용 캡처는 각 화면 주소 뒤에 <code className="text-sage">?frame=0</code>을 붙이면 기기 테두리 없이 화면만 나와요.</p>
        </section>
      </div>
    </div>
  );
}

function Device({ to, icon, title, size, desc, tint }: { to: string; icon: ReactNode; title: string; size: string; desc: string; tint: string }) {
  return (
    <div className="flex flex-col rounded-[28px] border border-line bg-card p-6">
      <span className={`flex h-12 w-12 items-center justify-center rounded-[16px] bg-gradient-to-br text-screen ${tint}`}>{icon}</span>
      <p className="mt-4 text-[20px] font-bold">{title}</p>
      <p className="num text-[14px] text-sub">{size}</p>
      <p className="mt-2 text-[15px] text-sub">{desc}</p>
      <div className="mt-5 flex gap-2">
        <Link to={to} className="rounded-full bg-sage px-4 py-2 text-[15px] font-bold text-sage-dark">열기</Link>
        <a href={href(to)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full border border-line px-4 py-2 text-[15px] font-bold">새 탭 <ArrowUpRight size={16} /></a>
      </div>
    </div>
  );
}
