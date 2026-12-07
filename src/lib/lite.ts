/**
 * 가벼운 모드 — 사양이 낮은 컴퓨터에서 자동으로 켜져요.
 * 유리 흐림(backdrop-filter) · 큰 배경 흐림 · 계속 도는 효과를 끄고, 움직임도 줄여요.
 * 주소에 ?lite=1 이면 강제로 켜고, ?lite=0 이면 강제로 꺼요. (예전 ?glass=0 도 켜짐)
 */
const KEY = 'sai-lite';
const listeners = new Set<(v: boolean) => void>();
let on = false;

function apply(v: boolean) {
  on = v;
  document.documentElement.classList.toggle('flat', v);
  try { sessionStorage.setItem(KEY, v ? '1' : '0'); } catch { /* 무시 */ }
  listeners.forEach((f) => f(v));
}

export const isLite = () => on;
export function onLite(f: (v: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

export function initLite() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? location.search);
  const force = q.get('lite') ?? (q.get('glass') === '0' ? '1' : null);
  if (force === '1' || force === '0') { apply(force === '1'); return; }
  let saved: string | null = null;
  try { saved = sessionStorage.getItem(KEY); } catch { /* 무시 */ }
  if (saved === '1') { apply(true); return; }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  if (weak || weakGpu()) { apply(true); return; }
  // 처음 몇 초 동안 화면이 실제로 몇 프레임 나오는지 재 봐요 (느리면 가벼운 모드로)
  let frames = 0, slow = 0, last = performance.now();
  const start = last + 800; // 첫 로딩 순간은 빼고
  const tick = (t: number) => {
    if (t > start) { frames++; if (t - last > 34) slow++; }
    last = t;
    if (t < start + 2500) requestAnimationFrame(tick);
  else if (frames > 10 && slow / frames > 0.2) apply(true);
  };
  requestAnimationFrame(tick);
}

/** 사무용 PC에 흔한 내장 그래픽 · 소프트웨어 렌더러면 처음부터 가벼운 모드 */
function weakGpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|basic render|microsoft basic|intel(r) (hd|uhd)|intel.*(hd|uhd) graphics/i.test(r);
  } catch { return false; }
}
