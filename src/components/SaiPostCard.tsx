import type { SaiPost } from '../lib/types';

/** 사이포스트 결과 막대 — 함께 확인한 기록 */
export function SaiPostResult({ post, size = 20, theme = 'dark' }: { post: SaiPost; size?: number; theme?: 'dark' | 'light' }) {
  const { heard, me, unsure } = post.responses;
  const total = Math.max(1, heard + me + unsure);
  const rows = [
    { label: '저도 들었어요', v: heard, c: '#8FC7B1' },
    { label: '이때는 저예요', v: me, c: '#F7B98F' },
    { label: '잘 모르겠어요', v: unsure, c: theme === 'dark' ? '#5c6068' : '#c9c1b5' },
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-[14px] w-full overflow-hidden rounded-full" style={{ background: theme === 'dark' ? '#2a2d33' : '#efe9e0' }}>
        {rows.map((r) => <span key={r.label} style={{ width: `${(r.v / total) * 100}%`, background: r.c }} />)}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1" style={{ fontSize: size }}>
        {rows.map((r) => (
          <span key={r.label} className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: r.c }} />
            <span className={theme === 'dark' ? 'text-sub' : 'text-[#6f685f]'}>{r.label}</span>
            <b className="num">{r.v}세대</b>
          </span>
        ))}
      </div>
    </div>
  );
}
