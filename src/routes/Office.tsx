import { Check, Clock, Eye, EyeOff, Send, ShieldCheck } from 'lucide-react';
import { Fragment, useState } from 'react';
import { DeviceFrame } from '../components/DeviceFrame';
import { StepTracker } from '../components/StepTracker';
import { Toast, useToast } from '../components/Toast';
import { SOUNDS, TIME_SLOTS } from '../lib/composeMessage';
import type { Complaint, Step } from '../lib/types';
import { useSai } from '../store/useSaiStore';
import { FLOOR_DB, FLOOR_HOURS } from '../store/mock';
import { dbColor } from '../lib/db';

/** 7동 층별 · 시간대별 평균 dB (세대 비공개) — 어느 시간에 소리가 몰리는지 보고 공동 안내에 씀 */
function FloorHeat() {
  const floors = Object.keys(FLOOR_DB).map(Number).sort((a, b) => b - a);
  return (
    <div className="mt-4 flex-1 rounded-[20px] border border-beige glass-light p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-[18px] font-bold">7동 오늘 밤 · 층별 평균 dB</p>
        <p className="text-[14px] text-[#8a8278]">세대는 표시하지 않아요 · 공동 안내용</p>
      </div>
      <div className="mt-3 grid gap-[3px]" style={{ gridTemplateColumns: `48px repeat(${FLOOR_HOURS.length}, 1fr)` }}>
        <span />
        {FLOOR_HOURS.map((h) => <span key={h} className="num text-center text-[14px] text-[#8a8278]">{h}시</span>)}
        {floors.map((f) => (
          <Fragment key={f}>
            <span key={`l${f}`} className="num text-[14px] font-bold leading-[20px]">{f}F</span>
            {FLOOR_DB[f].map((v, i) => (
              <span key={`${f}-${i}`} title={`${f}F ${FLOOR_HOURS[i]}시 ${v}dB`} className="num h-[20px] rounded-[4px] text-center text-[14px] leading-[20px]"
                style={{ background: dbColor(v), opacity: 0.35 + Math.min(1, (v - 30) / 25) * 0.65, color: '#1b1c1f' }}>{v > 45 ? v : ''}</span>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

const STATUS: Record<Step, { label: string; cls: string }> = {
  received: { label: '새 접수', cls: 'bg-[#fff1e6] text-[#b4561a]' },
  reviewed: { label: '확인 중', cls: 'bg-[#efeafd] text-purple' },
  delivered: { label: '답변 대기', cls: 'bg-[#f6efe0] text-gold' },
  replied: { label: '답변 완료', cls: 'bg-[#e4f2ec] text-sage-dark' },
  closed: { label: '종료', cls: 'bg-[#eee] text-[#666]' },
  escalate: { label: '상담 연결', cls: 'bg-[#fde6e1] text-[#b4321a]' },
};

export default function Office() {
  return (
    <DeviceFrame width={1440} height={900} kind="desktop" label="관리사무소 대시보드">
      <OfficeScreen />
    </DeviceFrame>
  );
}

function OfficeScreen() {
  const complaints = useSai((s) => s.complaints);
  const [sel, setSel] = useState('A-1203-07');
  const c = complaints.find((x) => x.id === sel) ?? complaints[0];
  const toast = useToast();
  const counts = (s: Step[]) => complaints.filter((x) => s.includes(x.step)).length;
  return (
    <div className="stage-light relative flex h-full text-ink">
      <Toast msg={toast.msg} size={20} theme="light" />
      <div className="flex min-w-0 flex-1 flex-col p-10">
        <div className="flex items-center gap-4">
          <h1 className="text-[34px] font-bold">관리사무소</h1>
          <span className="flex items-center gap-1.5 rounded-full bg-sage-dark px-4 py-1.5 text-[16px] font-bold text-white"><ShieldCheck size={18} /> 확인하고 전달만</span>
          <span className="ml-auto text-[16px] text-[#8a8278]">12월 3일 · 22:45</span>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-4">
          {([['새 접수', ['received'], '#FF8A3D'], ['확인 중', ['reviewed'], '#6E5BD0'], ['답변 대기', ['delivered', 'escalate'], '#A0750E'], ['답변 완료', ['replied', 'closed'], '#2E5B4A']] as const).map(([l, s, col]) => (
            <div key={l} className="rounded-[20px] border border-beige glass-light p-5">
              <p className="text-[16px] text-[#8a8278]">{l}</p>
              <p className="num text-[40px] font-bold" style={{ color: col }}>{counts([...s])}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 shrink-0 overflow-hidden rounded-[20px] border border-beige glass-light">
          <table className="w-full text-left text-[18px]">
            <thead className="border-b border-beige bg-white/40 text-[15px] text-[#8a8278]">
              <tr><th className="px-6 py-3 font-medium">접수번호</th><th className="px-6 py-3 font-medium">동 · 시간대 · 소리</th><th className="px-6 py-3 font-medium">상태</th><th className="px-6 py-3 font-medium">액션</th></tr>
            </thead>
            <tbody>
              {complaints.map((x) => (
                <tr key={x.id} onClick={() => setSel(x.id)} className={`cursor-pointer border-b border-beige last:border-0 ${x.id === c.id ? 'bg-[#eef6f2]' : 'hover:bg-[#faf7f2]'}`}>
                  <td className="num px-6 py-4 font-bold">{x.id}</td>
                  <td className="px-6 py-4">{x.building} · {TIME_SLOTS[x.timeSlot].label} · {SOUNDS[x.soundType].short}</td>
                  <td className="px-6 py-4"><span className={`rounded-full px-3 py-1 text-[15px] font-bold ${STATUS[x.step].cls}`}>{STATUS[x.step].label}</span></td>
                  <td className="px-6 py-4 text-[16px] font-bold text-sage-dark">{x.step === 'received' ? '확인하기' : x.step === 'reviewed' ? '위층 전달' : '보기'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <FloorHeat />
        <p className="mt-4 text-[16px] text-[#8a8278]">보낸 세대 정보는 위층에 공개하지 않고, 내용(시간 · 소리)만 해당 세대 인터폰으로 보내요</p>
      </div>
      <Detail key={c.id + c.step} c={c} toast={toast.show} />
    </div>
  );
}

function Detail({ c, toast }: { c: Complaint; toast: (m: string) => void }) {
  const [reveal, setReveal] = useState(false);
  const [target, setTarget] = useState(c.toUnit || '802');
  const review = useSai((s) => s.review);
  const deliver = useSai((s) => s.deliver);
  const skip = useSai((s) => s.skip72h);
  const upstairs = String(Number(c.fromUnit) + 100);
  return (
    <aside className="flex w-[480px] shrink-0 flex-col border-l border-beige glass-light p-8">
      <p className="num text-[15px] font-bold text-[#8a8278]">{c.id}</p>
      <h2 className="text-[26px] font-bold">{c.building} · {c.timeRange}</h2>
      <div className="mt-5 rounded-[18px] bg-white/40 px-2 py-4"><StepTracker complaint={c} size="sm" theme="light" /></div>

      <p className="mt-6 text-[15px] font-bold text-[#8a8278]">다듬어진 문장 · 위층에 이대로 전해져요</p>
      <p className="mt-1 rounded-[16px] border border-beige p-4 text-[18px] leading-relaxed">{c.message}</p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-[16px] border border-beige p-4">
          <p className="text-[15px] text-[#8a8278]">신고 세대 · 관리사무소만</p>
          <button onClick={() => setReveal((v) => !v)} className="mt-1 flex items-center gap-2 text-[22px] font-bold">
            <span className="num">{reveal ? `${c.fromUnit}호` : `${c.fromUnit[0]}**호`}</span>{reveal ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div className="rounded-[16px] border border-beige p-4">
          <label className="text-[15px] text-[#8a8278]" htmlFor="target">대상 세대 지정</label>
          <select id="target" value={target} disabled={c.step !== 'received'} onChange={(e) => setTarget(e.target.value)} className="num mt-1 block w-full bg-transparent text-[22px] font-bold">
            {[upstairs, String(Number(upstairs) - 1), String(Number(upstairs) + 1)].map((u) => <option key={u} value={u}>{u}호{u === upstairs ? ' · 위층' : ''}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-auto space-y-3">
        {c.step === 'received' && (
          <button onClick={() => { review(c.id, target); toast(`확인했어요 · 대상 ${target}호`); }} className="flex w-full items-center justify-center gap-2 rounded-full bg-sage-dark py-4 text-[20px] font-bold text-white"><Check size={22} /> 확인</button>
        )}
        {c.step === 'reviewed' && (
          <button onClick={() => { deliver(c.id); toast(`${c.toUnit}호 인터폰으로 전달했어요`); }} className="flex w-full items-center justify-center gap-2 rounded-full bg-orange py-4 text-[20px] font-bold text-white"><Send size={20} /> 위층 인터폰으로 전달</button>
        )}
        {c.step === 'delivered' && (
          <button onClick={() => { skip(c.id); toast('72시간 미응답 · 다음 단계를 안내했어요'); }} className="flex w-full items-center justify-center gap-2 rounded-full border border-beige py-4 text-[18px] font-bold"><Clock size={20} /> 시간 건너뛰기 (72시간 미응답 재현)</button>
        )}
        {(c.step === 'replied' || c.step === 'closed') && c.reply && (
          <div className="rounded-[16px] bg-[#e4f2ec] p-4"><p className="text-[15px] font-bold text-sage-dark">위층 답장</p><p className="text-[18px]">“{c.reply.text}”</p></div>
        )}
        {c.step === 'escalate' && <p className="rounded-[16px] bg-[#fde6e1] p-4 text-[17px]">입주민에게 상담 · 조정 기관을 안내했어요</p>}
      </div>
    </aside>
  );
}
