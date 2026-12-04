import { useId } from 'react';

/**
 * 사이(SAI) 브랜드 마크 — 피그마 '브랜드 · 로고' 페이지에서 만든 것과 같은 도형.
 * 두 막대 = 위층 · 아랫집, 가운데 물결 = 크기만 기록하는 소리가 두 집 '사이'를 부드럽게 지나가요.
 */
export function SaiMark({ size = 56, tone = 'grad', animate = true }: { size?: number; tone?: 'grad' | 'dark' | 'light'; animate?: boolean }) {
  const id = useId().replace(/:/g, '');
  const bg = tone === 'grad' ? `url(#g${id})` : tone === 'dark' ? '#12141C' : '#fff';
  const bar = tone === 'dark' ? `url(#g${id})` : '#0E0F11';
  const wave = tone === 'light' ? '#B99CF7' : '#fff';
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" role="img" aria-label="사이">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7A8E0" /><stop offset=".5" stopColor="#B99CF7" /><stop offset="1" stopColor="#7AA7F7" />
        </linearGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="30" fill={bg} />
      <rect x="1" y="1" width="126" height="126" rx="29" fill={`url(#h${id})`} />
      <rect x="26" y="26" width="76" height="20" rx="10" fill={bar} />
      <rect x="26" y="82" width="76" height="20" rx="10" fill={bar} />
      <path d="M30 64 C 41 54, 53 54, 64 64 S 87 74, 98 64" fill="none" stroke={wave} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={animate ? 90 : undefined} className={animate ? 'sai-wave' : undefined} />
    </svg>
  );
}

/** 가로 락업: 마크 + '사이' 워드마크 */
export function SaiLockup({ size = 56, sub }: { size?: number; sub?: string }) {
  return (
    <span className="flex items-center gap-3">
      <SaiMark size={size} />
      <span className="leading-none">
        <span className="block font-bold" style={{ fontSize: size * 0.6, letterSpacing: '-0.04em' }}>사이</span>
        {sub && <span className="mt-1 block font-bold text-lavender" style={{ fontSize: Math.max(14, size * 0.26) }}>{sub}</span>}
      </span>
    </span>
  );
}
