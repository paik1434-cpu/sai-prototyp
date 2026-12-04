import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSai } from '../store/useSaiStore';

/** 한 화면 시연: 기기 4~5개를 같은 페이지에 띄워 상태가 이어지는 걸 바로 보여 준다 */
const SCREENS = [
  ['1F 패널', '/panel'],
  ['관리사무소', '/office'],
  ['802호 인터폰 · 위층', '/intercom/802'],
  ['702호 인터폰 · 아랫집', '/intercom/702'],
  ['사이 앱 · 702호', '/app'],
] as const;

export default function Demo() {
  const reset = useSai((s) => s.reset);
  const base = location.pathname;
  return (
    <div className="flex h-full flex-col bg-[#08090a] p-3 text-white">
      <div className="mb-2 flex items-center gap-3 px-1">
        <Link to="/" className="flex items-center gap-1 text-[14px] text-sub"><ArrowLeft size={16} /> 기기 목록</Link>
        <p className="text-[15px] font-bold">한 화면 시연 · 패널에서 신고 → 관리사무소 확인 · 전달 → 802 답장 → 702 확인</p>
        <button onClick={reset} className="ml-auto flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[14px]"><RotateCcw size={14} /> 초기화</button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[0.55fr_1fr_1fr] grid-rows-2 gap-3">
        {SCREENS.map(([label, path], i) => (
          <div key={path} className={`relative overflow-hidden rounded-[14px] border border-line ${i === 0 ? 'row-span-2' : ''}`}>
            <span className="absolute left-2 top-2 z-10 rounded-full bg-black px-2 py-0.5 text-[14px] text-sub">{label}</span>
            <iframe title={label} src={`${base}#${path}`} className="h-full w-full border-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
