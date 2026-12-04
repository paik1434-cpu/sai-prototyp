import { THRESHOLD } from '../store/mock';
import { dbColor } from '../lib/db';

/** 24시간 dB 막대 (시간대별 최고값). hours 강조 가능 */
export function DayDbChart({ data, height = 220, highlight, onPick, fontSize = 16 }: {
  data: number[]; height?: number; highlight?: number; onPick?: (h: number) => void; fontSize?: number;
}) {
  const max = 70, min = 25;
  const h = (v: number) => ((v - min) / (max - min)) * (height - 30);
  return (
    <div className="relative w-full" style={{ height }}>
      <div className="absolute inset-x-0 border-t-2 border-dashed border-[#4a4e56]" style={{ bottom: 30 + h(THRESHOLD) }}>
        <span className="num absolute -top-6 right-0 text-sub" style={{ fontSize: 14 }}>기준 {THRESHOLD}dB</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end gap-[3px]" style={{ height }}>
        {data.map((v, i) => (
          <button
            key={i}
            onClick={() => onPick?.(i)}
            aria-label={`${i}시 ${v}dB`}
            className="group flex flex-1 flex-col items-center justify-end"
            style={{ height }}
          >
            {highlight === i && <span className="num mb-1 font-bold" style={{ fontSize, color: dbColor(v) }}>{v}</span>}
            <span
              className="w-full rounded-t-[6px] transition-opacity"
              style={{ height: h(v), background: dbColor(v), opacity: highlight === undefined || highlight === i ? 1 : 0.45 }}
            />
            <span className="num mt-1 h-[24px] text-sub" style={{ fontSize: 14 }}>{i % 3 === 0 ? i : ''}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
