import { useId } from 'react';

/**
 * SAI 브랜드 마크 — 피그마 '브랜드 · 로고' 페이지의 영문 로고(SAI / Icon)와 같은 도형.
 * 두 막대 = 위층 · 아랫집, 가운데 물결 = 크기만 기록하는 소리가 두 집 '사이'를 부드럽게 지나가요.
 * 피그마 64 단위 → 여기선 128 단위(×2): 모서리 32, 막대 x28 w72 h16 (y30 · y82), 물결 폭 54 굵기 6.
 */
export function SaiMark({ size = 56, tone = 'grad', animate = true }: { size?: number; tone?: 'grad' | 'dark' | 'light'; animate?: boolean }) {
  const id = useId().replace(/:/g, '');
  const bg = tone === 'grad' ? `url(#g${id})` : tone === 'dark' ? '#12141C' : '#fff';
  const bar = tone === 'dark' ? `url(#g${id})` : '#14101E';
  const wave = tone === 'light' ? '#B99CF7' : '#fff';
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" role="img" aria-label="SAI">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7A8E0" /><stop offset=".5" stopColor="#B99CF7" /><stop offset="1" stopColor="#7AA7F7" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="32" fill={bg} />
      <rect x="28" y="30" width="72" height="16" rx="8" fill={bar} />
      <rect x="28" y="82" width="72" height="16" rx="8" fill={bar} />
      <path d="M37 64 C43 58, 49 58, 55 64 S67 70, 73 64 S85 58, 91 64" fill="none" stroke={wave} strokeWidth="6" strokeLinecap="round"
        strokeDasharray={animate ? 90 : undefined} className={animate ? 'sai-wave' : undefined} />
    </svg>
  );
}

/** 영문 워드마크 'SAI' (분홍 → 보라 → 파랑 그라데이션 글자) */
export function SaiWordmark({ size = 40 }: { size?: number }) {
  return (
    <span aria-label="SAI" className="inline-block font-bold leading-none"
      style={{ fontSize: size, letterSpacing: '0.06em', backgroundImage: 'linear-gradient(90deg,#F7A8E0,#B99CF7 55%,#7AA7F7)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
      SAI
    </span>
  );
}

/** 가로 락업: 마크 + 'SAI' 워드마크 (피그마 SAI Logo — Horizontal) */
export function SaiLockup({ size = 56, sub }: { size?: number; sub?: string }) {
  return (
    <span className="flex items-center gap-3">
      <SaiMark size={size} />
      <span className="leading-none">
        <SaiWordmark size={size * 0.82} />
        {sub && <span className="mt-1 block font-bold text-lavender" style={{ fontSize: Math.max(14, size * 0.26) }}>{sub}</span>}
      </span>
    </span>
  );
}
