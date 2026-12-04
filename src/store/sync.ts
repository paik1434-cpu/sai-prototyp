import { initialState, type SharedState } from './mock';

// 저장 형식이 바뀌면 숫자를 올려요 — 예전 버전으로 저장된 데이터 때문에 화면이 깨지지 않게
const KEY = 'sai-shared-state-v3';
const OLD_KEYS = ['sai-shared-state-v1', 'sai-shared-state-v2'];

/** 저장된 데이터가 지금 형식과 맞는지 확인하고, 빠진 칸은 기본값으로 채워요 */
function sanitize(x: unknown): SharedState | null {
  if (!x || typeof x !== 'object') return null;
  const d = initialState();
  const s = x as Partial<SharedState>;
  const arr = <T,>(v: unknown, ok: (i: any) => boolean, fb: T[]): T[] => (Array.isArray(v) && v.every(ok) ? (v as T[]) : fb);
  return {
    complaints: arr(s.complaints, (c) => c && typeof c.id === 'string' && Array.isArray(c.history) && typeof c.step === 'string', d.complaints),
    saiPosts: arr(s.saiPosts, (p) => p && p.responses && Array.isArray(p.answeredBy), d.saiPosts),
    weeklyDiscomfort: s.weeklyDiscomfort && typeof s.weeklyDiscomfort === 'object' ? s.weeklyDiscomfort : d.weeklyDiscomfort,
    signals: arr(s.signals, (g) => g && typeof g.to === 'string', d.signals),
    careTimes: arr(s.careTimes, (c) => c && Array.isArray(c.joinedBy) && typeof c.count === 'number', d.careTimes),
    laundryShift: typeof s.laundryShift === 'boolean' ? s.laundryShift : d.laundryShift,
    version: typeof s.version === 'number' ? s.version : 0,
  };
}

export function clearSaved() {
  try { [KEY, ...OLD_KEYS].forEach((k) => localStorage.removeItem(k)); } catch { /* 무시 */ }
}
type Listener = (s: SharedState) => void;

let channel: BroadcastChannel | null = null;
try {
  channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sai') : null;
} catch {
  channel = null;
}

export function loadState(): SharedState | null {
  try {
    OLD_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function publish(state: SharedState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* 저장 공간이 없어도 시연은 계속 */
  }
  channel?.postMessage(state);
}

export function subscribe(fn: Listener) {
  const onMsg = (e: MessageEvent<SharedState>) => { const s = sanitize(e.data); if (s) fn(s); };
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) { try { const s = sanitize(JSON.parse(e.newValue)); if (s) fn(s); } catch { /* 무시 */ } }
  };
  channel?.addEventListener('message', onMsg);
  // BroadcastChannel이 없을 때 대신 storage 이벤트를 쓴다
  if (!channel) window.addEventListener('storage', onStorage);
  return () => {
    channel?.removeEventListener('message', onMsg);
    window.removeEventListener('storage', onStorage);
  };
}
