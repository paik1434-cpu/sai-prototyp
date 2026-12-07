import { useEffect, useState } from 'react';
import { useSai } from '../store/useSaiStore';

/**
 * 발표 시연 가이드 — 처음 보는 사람(교수님)이 빛나는 곳만 따라 누르면 앱의 모든 기능을 한 바퀴 돌아요.
 * 3장: ① 아랫집 인터폰(개인) ② 윗집 월패드(개인) ③ 엘리베이터 키오스크(공용)
 * 단계가 끝나는 기준: 공유 상태(신호·확인·배려시간) 또는 ‘그 버튼을 눌렀는지’(doneOn).
 */
type SaiState = ReturnType<typeof useSai.getState>;
export type Step = {
  key: string; chapter: 0 | 1 | 2; title: string; hint: string;
  /** 누를 곳 후보(앞이 우선) — 화면에 보이는 첫 번째에 표시 */
  targets: [string, string][];
  /** 이 선택자를 누르면 끝 (없으면 targets 전부) */
  doneOn?: string;
  /** 공유 상태로 끝을 판단 */
  doneIf?: (s: SaiState, seen: boolean) => boolean;
};
export const CHAPTERS = [
  { device: '아랫집 인터폰', scope: '개인' as const, path: '/intercom/702' },
  { device: '윗집 월패드', scope: '개인' as const, path: '/intercom/802' },
  { device: '엘리베이터 키오스크', scope: '공용' as const, path: '/kiosk' },
];
const CLOSE = 'button[aria-label="닫기"]';
const sig = (s: SaiState) => s.signals.find((x) => x.to === '802');
const joined = (s: SaiState) => s.careTimes.some((c) => c.joinedBy.includes('702'));

export const STEPS: Step[] = [
  // ① 아랫집 인터폰 — 우리 집에 들린 소리
  { key: 'room', chapter: 0, title: '방마다 들린 소리', hint: '아이방을 눌러요', targets: [['[data-guide="room-kids"]', '아이방을 눌러요']] },
  { key: 'hour', chapter: 0, title: '시간대별 소리', hint: '22시를 눌러요', targets: [['[data-guide="ic-hour-4"]', '22시를 눌러요']] },
  { key: 'bldg', chapter: 0, title: '위·아래층과 비교', hint: '우리 동을 눌러요', targets: [['[data-guide="scene-building"]', '우리 동을 눌러요']] },
  { key: 'back', chapter: 0, title: '다시 우리 집', hint: '우리 집을 눌러요', targets: [['[data-guide="scene-home"]', '우리 집을 눌러요']] },
  { key: 'signal', chapter: 0, title: '쉿 신호 보내기', hint: '종을 눌러요', targets: [['[data-guide="bell"]', '종을 눌러요']], doneIf: (s) => !!sig(s) },
  { key: 'complaint', chapter: 0, title: '민원 진행 보기', hint: '민원을 눌러요', targets: [['[data-guide="rail-complaint"]', '민원을 눌러요']] },
  { key: 'post', chapter: 0, title: '사이포스트', hint: '사이포스트를 눌러요', targets: [['[data-guide="rail-post"]', '사이포스트를 눌러요']] },
  { key: 'log', chapter: 0, title: '우리 집 기록', hint: '기록을 눌러요', targets: [['[data-guide="rail-log"]', '기록을 눌러요']] },
  // ② 윗집 월패드 — 아이콘만 뜨는 알림
  { key: 'ring', chapter: 1, title: '윗집에 알림 도착', hint: '확인을 눌러요', targets: [['[data-guide="ack"]', '확인을 눌러요']], doneIf: (s) => !!sig(s)?.seen },
  // ③ 키오스크 — 모두가 보는 우리 동
  { key: 'khour', chapter: 2, title: '시간대별 우리 동', hint: '23시를 눌러요', targets: [['[data-guide="k-hour-5"]', '23시를 눌러요']] },
  { key: 'floor', chapter: 2, title: '층 열어 보기', hint: '8층 창문을 눌러요', targets: [['button[aria-label="803호"]', '8층 창문을 눌러요']] },
  { key: 'enter', chapter: 2, title: '집 안으로', hint: '803호를 눌러요', targets: [['polygon[aria-label="803호로 들어가기"]', '803호를 눌러요']] },
  { key: 'out', chapter: 2, title: '건물로 돌아오기', hint: '돌아가기를 눌러요', targets: [['button[aria-label="우리 동으로"]', '돌아가기를 눌러요'], ['[data-guide="dock-home"]', '우리 동을 눌러요']] },
  { key: 'kfloor', chapter: 2, title: '오늘 층별', hint: '오늘 층별 → 닫기', doneOn: CLOSE, targets: [[CLOSE, '보고 닫아요'], ['[data-guide="dock-floor"]', '오늘 층별을 눌러요']] },
  { key: 'kpost', chapter: 2, title: '사이포스트 함께 묻기', hint: '사이포스트 → 닫기', doneOn: CLOSE, targets: [[CLOSE, '보고 닫아요'], ['[data-guide="dock-post"]', '사이포스트를 눌러요']] },
  { key: 'counsel', chapter: 2, title: '상담 안내', hint: '상담 안내 → 닫기', doneOn: CLOSE, targets: [[CLOSE, '보고 닫아요'], ['[data-guide="dock-counsel"]', '상담 안내를 눌러요']] },
  { key: 'care', chapter: 2, title: '배려시간 함께하기', hint: '배려시간 → 시간 고르기 → 함께하기', doneIf: (s) => joined(s),
    targets: [['[data-guide="join"]:not([disabled])', '함께하기를 눌러요'], ['[data-guide="care-card"]', '시간 하나를 골라요'], ['[data-guide="dock-care"]', '배려시간을 눌러요']] },
  { key: 'bubbles', chapter: 2, title: '창문마다 말풍선', hint: '확인을 누르면 건물 전체에 퍼져요', doneIf: (s, seen) => joined(s) && seen,
    targets: [['[data-guide="done-ok"]', '확인을 눌러요']] },
];
export const stepIndex = (key: string) => STEPS.findIndex((s) => s.key === key);
/** 홈 이야기 카드 4장이 가리키는 단계 */
export const HIGHLIGHTS = ['signal', 'ring', 'care', 'bubbles'].map(stepIndex);
export const stepPath = (i: number) => CHAPTERS[STEPS[i].chapter].path;

const KEY = 'sai-guide', SEEN = 'sai-guide-bubbles', CLICKED = 'sai-guide-clicked';
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());
const ss = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* 무시 */ } },
};
const clicked = (): string[] => { try { return JSON.parse(ss.get(CLICKED) ?? '[]'); } catch { return []; } };

export const guideOn = () => ss.get(KEY) === '1';
export function setGuide(v: boolean) { ss.set(KEY, v ? '1' : '0'); ping(); }
export function markBubblesSeen() { ss.set(SEEN, '1'); ping(); }
export function markClicked(key: string) { const c = clicked(); if (!c.includes(key)) { ss.set(CLICKED, JSON.stringify([...c, key])); ping(); } }

/** 단계별 완료 여부 + 지금 할 단계 */
export function useGuide() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  const state = useSai();
  const seen = ss.get(SEEN) === '1', c = clicked();
  const done = STEPS.map((s) => (s.doneIf ? s.doneIf(state, seen) : c.includes(s.key)));
  const cur = done.findIndex((d) => !d);
  return { on: guideOn(), done, cur, all: cur === -1 };
}

/** k번째 단계부터 시연: 앞 단계 결과를 미리 만들어 두고 그 화면으로 가요 (0 = 처음부터) */
export function prepareStep(k: number) {
  const s = useSai.getState();
  s.reset();
  if (k > stepIndex('signal')) s.sendSignal('702', '잠시 조용히 부탁해요');
  if (k > stepIndex('ring')) s.markSignalsSeen('802');
  if (k > stepIndex('care')) s.joinCareTime(useSai.getState().careTimes[0].id, '702');
  ss.set(CLICKED, JSON.stringify(STEPS.slice(0, k).map((x) => x.key)));
  ss.set(SEEN, '0');
  try { sessionStorage.removeItem('sai-fly'); } catch { /* 무시 */ } // 시연마다 날아 들어오는 장면부터
  setGuide(true);
  return stepPath(k);
}
