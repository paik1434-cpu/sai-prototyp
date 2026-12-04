import { Check } from 'lucide-react';
import type { Complaint, Step } from '../lib/types';

const ORDER: Step[] = ['received', 'reviewed', 'delivered', 'replied'];
const LABEL: Record<string, string> = { received: '접수', reviewed: '확인', delivered: '전달', replied: '답변' };
const SUB: Record<string, string> = { received: '', reviewed: '관리사무소', delivered: '위층 인터폰', replied: '' };

export function stepIndex(step: Step) {
  if (step === 'closed') return 4;
  if (step === 'escalate') return 2;
  return ORDER.indexOf(step);
}

/** 4단계 트래커: 끝난 단계는 세이지, 현재 단계는 오렌지 */
export function StepTracker({ complaint, size = 'lg', theme = 'dark' }: {
  complaint: Complaint; size?: 'lg' | 'md' | 'sm'; theme?: 'dark' | 'light';
}) {
  const cur = stepIndex(complaint.step);
  const doneAll = complaint.step === 'replied' || complaint.step === 'closed';
  const dim = theme === 'dark' ? '#3a3d44' : '#d9d2c7';
  const subColor = theme === 'dark' ? 'text-sub' : 'text-[#8a8278]';
  const dims = {
    lg: { dot: 44, label: 36, sub: 22, line: 6, icon: 24 },
    md: { dot: 30, label: 22, sub: 15, line: 4, icon: 16 },
    sm: { dot: 22, label: 16, sub: 14, line: 3, icon: 13 },
  }[size];

  return (
    <ol className="flex w-full items-start">
      {ORDER.map((s, i) => {
        const done = i < cur || (doneAll && i <= cur);
        const current = i === cur && !doneAll;
        const color = done ? '#8FC7B1' : current ? '#FF8A3D' : dim;
        const at = complaint.history.find((h) => h.step === s)?.at;
        const sub = s === 'received' ? at : s === 'replied' ? (at ? `${at.split(' ')[1]} 도착` : '') : SUB[s];
        return (
          <li key={s} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span
                className="absolute top-0 right-1/2 w-full"
                style={{ height: dims.line, marginTop: dims.dot / 2 - dims.line / 2, background: i <= cur || doneAll ? (i <= cur ? '#8FC7B1' : dim) : dim }}
              />
            )}
            <span
              className="relative z-10 flex items-center justify-center rounded-full"
              style={{ width: dims.dot, height: dims.dot, background: done || current ? color : 'transparent', border: `${dims.line}px solid ${color}` }}
            >
              {done && <Check size={dims.icon} strokeWidth={3} color={theme === 'dark' ? '#0E0F11' : '#fff'} />}
              {current && <span className="rounded-full bg-white" style={{ width: dims.dot / 3, height: dims.dot / 3 }} />}
            </span>
            <span
              className="mt-2 font-bold"
              style={{ fontSize: dims.label, color: current ? '#FF8A3D' : done ? (theme === 'dark' ? '#fff' : '#1b1c1f') : theme === 'dark' ? '#5c6068' : '#b4ab9f' }}
            >
              {LABEL[s]}
            </span>
            {sub && <span className={`num mt-1 ${subColor}`} style={{ fontSize: dims.sub }}>{sub}</span>}
          </li>
        );
      })}
    </ol>
  );
}
