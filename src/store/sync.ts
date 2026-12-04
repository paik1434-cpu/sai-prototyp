import type { SharedState } from './mock';

const KEY = 'sai-shared-state-v1';
type Listener = (s: SharedState) => void;

let channel: BroadcastChannel | null = null;
try {
  channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sai') : null;
} catch {
  channel = null;
}

export function loadState(): SharedState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SharedState) : null;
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
  const onMsg = (e: MessageEvent<SharedState>) => fn(e.data);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) fn(JSON.parse(e.newValue));
  };
  channel?.addEventListener('message', onMsg);
  // BroadcastChannel이 없을 때 대신 storage 이벤트를 쓴다
  if (!channel) window.addEventListener('storage', onStorage);
  return () => {
    channel?.removeEventListener('message', onMsg);
    window.removeEventListener('storage', onStorage);
  };
}
