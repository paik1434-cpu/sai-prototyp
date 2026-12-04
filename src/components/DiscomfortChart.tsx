/** (C) 이번 주, 아랫집이 불편했던 시간 — 불편 응답 횟수 (소리 크기가 아님) */
export function DiscomfortChart({ data, height = 260, theme = 'dark' }: { data: Record<string, number>; height?: number; theme?: 'dark' | 'light' }) {
  const entries = Object.entries(data);
  const max = Math.max(...entries.map(([, v]) => v));
  const hot = (h: string) => h === '21' || h === '22';
  return (
    <div className="flex w-full items-end gap-4" style={{ height }} role="img" aria-label={`시간대별 불편 응답: ${entries.map(([h, v]) => `${h}시 ${v}회`).join(', ')}`}>
      {entries.map(([hour, v]) => (
        <div key={hour} className="flex flex-1 flex-col items-center justify-end" style={{ height }}>
          <span className="num mb-2 font-bold" style={{ fontSize: 24, color: hot(hour) ? '#FF8A3D' : theme === 'dark' ? '#8A8D93' : '#8a8278' }}>{v}</span>
          <span
            className="w-full rounded-[12px]"
            style={{ height: ((height - 80) * v) / max, background: hot(hour) ? '#FF8A3D' : theme === 'dark' ? '#3a3d44' : '#e7e1d8' }}
          />
          <span className="num mt-2 font-bold" style={{ fontSize: 22, color: hot(hour) ? '#FF8A3D' : theme === 'dark' ? '#fff' : '#1b1c1f' }}>{hour}시</span>
        </div>
      ))}
    </div>
  );
}
