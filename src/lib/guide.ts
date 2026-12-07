import { useEffect, useState } from 'react';
import { useSai } from '../store/useSaiStore';

/**
 * 발표 시연 가이드 — 처음 보는 사람(교수님)이 순서대로 누르기만 하면 홍보 영상의 흐름이 재현돼요.
 * 홈의 ‘시연 시작’을 누르면 켜지고(sessionStorage), 기기 화면 아래 가이드 바 + 누를 곳 표시가 떠요.
 */
export type StepKey = 'signal' | 'ring' | 'care' | 'bubbles';
export type Step = {
  key: StepKey; device: string; scope: '개인' | '공용'; title: string; hint: string; path: string;
  /** 누를 곳 후보(앞이 우선). 화면에 보이는 첫 번째에 표시해요 */
  targets: [string, string][];
};

export const STEPS: Step[] = [
  { key: 'signal', device: '아랫집 인터폰', scope: '개인', title: '쉿 신호 보내기', hint: '분홍 칸의 종을 눌러요', path: '/intercom/702',
    targets: [['[data-guide="bell"]', '종을 눌러요']] },
  { key: 'ring', device: '윗집 월패드', scope: '개인', title: '윗집에 알림 도착', hint: '확인을 눌러요', path: '/intercom/802',
    targets: [['[data-guide="ack"]', '확인을 눌러요']] },
  { key: 'care', device: '엘리베이터 키오스크', scope: '공용', title: '배려시간 함께하기', hint: '배려시간 → 시간 고르기 → 함께하기', path: '/kiosk',
    targets: [['[data-guide="join"]:not([disabled])', '함께하기를 눌러요'], ['[data-guide="care-card"]', '시간 하나를 골라요'], ['[data-guide="dock-care"]', '배려시간을 눌러요']] },
  { key: 'bubbles', device: '엘리베이터 키오스크', scope: '공용', title: '창문마다 말풍선', hint: '확인을 누르면 건물 전체에 퍼져요', path: '/kiosk',
    targets: [['[data-guide="done-ok"]', '확인을 눌러요']] },
];

const KEY = 'sai-guide';
const SEEN = 'sai-guide-bubbles';
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());

export const guideOn = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
export function setGuide(v: boolean) {
  try { sessionStorage.setItem(KEY, v ? '1' : '0'); if (v) sessionStorage.removeItem(SEEN); } catch { /* 무시 */ }
  ping();
}
export function markBubblesSeen() { try { sessionStorage.setItem(SEEN, '1'); } catch { /* 무시 */ } ping(); }

/** 단계별 완료 여부(공유 상태에서 계산) + 지금 할 단계 */
export function useGuide() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  const sig = useSai((s) => s.signals.find((x) => x.to === '802'));
  const joined = useSai((s) => s.careTimes.some((c) => c.joinedBy.includes('702')));
  let seen = false; try { seen = sessionStorage.getItem(SEEN) === '1'; } catch { /* 무시 */ }
  const done: Record<StepKey, boolean> = { signal: !!sig, ring: !!sig?.seen, care: joined, bubbles: joined && seen };
  const cur = STEPS.findIndex((s) => !done[s.key]);
  return { on: guideOn(), done, cur, all: cur === -1 };
}

/** k번째 단계부터 시연: 앞 단계 결과를 미리 만들어 두고 그 화면으로 가요 (0 = 처음부터) */
export function prepareStep(k: number) {
  const s = useSai.getState();
  s.reset();
  if (k >= 1) s.sendSignal('702', '잠시 조용히 부탁해요');
  if (k >= 2) s.markSignalsSeen('802');
  if (k >= 3) s.joinCareTime(useSai.getState().careTimes[0].id, '702');
  setGuide(true);
  return STEPS[k].path;
}
