import { useEffect, useState } from 'react';
import { useSai } from '../store/useSaiStore';

/**
 * 처음 쓰는 사람을 위한 기능 안내 — 화면의 기능을 하나씩 짚으며 ‘이게 무엇이고 왜 있는지’ 설명해요.
 * 이야기 순서(홍보 영상)를 따라가지 않고, 기기마다 기능을 차례로 소개해요.
 * 3장: ① 우리 집 인터폰(개인) ② 알림 받는 월패드(개인) ③ 엘리베이터 키오스크(공용)
 * 단계 끝: ‘다음’(설명만 하는 기능) · 그 버튼 누르기(doneOn) · 공유 상태(doneIf)
 */
type SaiState = ReturnType<typeof useSai.getState>;
export type Step = {
  key: string; chapter: 0 | 1 | 2;
  /** 기능 이름 */
  title: string;
  /** 무엇이고 왜 있는지 (한두 줄) */
  desc: string;
  /** 바에 보이는 짧은 할 일 */
  hint: string;
  /** 짚을 곳 후보(앞이 우선) — 화면에 보이는 첫 번째에 표시, 두 번째 값은 할 일 */
  targets: [string, string][];
  /** 설명만 하는 기능: ‘다음’을 누르면 끝 */
  next?: boolean;
  /** 이 선택자를 누르면 끝 (없으면 targets 전부) */
  doneOn?: string;
  /** 공유 상태로 끝을 판단 */
  doneIf?: (s: SaiState, seen: boolean) => boolean;
};
export const CHAPTERS = [
  { device: '우리 집 인터폰', scope: '개인' as const, path: '/show/intercom/702', sub: '우리 집에 들린 소리를 보고, 조용히 알려요' },
  { device: '알림 받는 월패드', scope: '개인' as const, path: '/intercom/802', sub: '신호가 아이콘으로만 도착해요' },
  { device: '엘리베이터 키오스크', scope: '공용' as const, path: '/show/kiosk', sub: '우리 동 모두가 함께 보는 화면' },
];
const CLOSE = 'button[aria-label="닫기"]';
const sig = (s: SaiState) => s.signals.find((x) => x.to === '802');
const joined = (s: SaiState) => s.careTimes.some((c) => c.joinedBy.includes('702'));

export const STEPS: Step[] = [
  // ① 우리 집 인터폰 — 702호 거실 벽
  { key: 'room', chapter: 0, title: '방마다 들린 소리', hint: '아이방을 눌러요',
    desc: '집 안 방마다 들린 소리 크기(dB)를 평면 위에 보여 줘요. 방을 누르면 그 방 기준으로 바뀌어요.',
    targets: [['[data-guide="room-kids"]', '아이방을 눌러 보세요']] },
  { key: 'gauge', chapter: 0, title: '소리 크기와 방향', hint: '보고 다음', next: true,
    desc: '지금 소리가 기준보다 큰지, 위·옆 어느 쪽에서 왔는지 알려 줘요. 소리는 남기지 않고 숫자(dB)만 남아요.',
    targets: [['[data-guide="gauge"]', '']] },
  { key: 'hour', chapter: 0, title: '시간대별 소리', hint: '22시를 눌러요',
    desc: '저녁 6시부터 밤 11시까지 언제 소리가 컸는지 한눈에 봐요. 막대를 누르면 그 시간으로 바뀌어요.',
    targets: [['[data-guide="ic-hour-4"]', '22시 막대를 눌러 보세요']] },
  { key: 'bldg', chapter: 0, title: '위·아래층과 비교', hint: '우리 동을 눌러요',
    desc: '우리 집만이 아니라 위·아래층 평균과 나란히 봐요. 어느 집인지는 보여 주지 않아요.',
    targets: [['[data-guide="scene-building"]', '우리 동을 눌러 보세요']] },
  { key: 'back', chapter: 0, title: '다시 우리 집', hint: '우리 집을 눌러요',
    desc: '같은 자리에서 다시 우리 집 평면으로 돌아와요.',
    targets: [['[data-guide="scene-home"]', '우리 집을 눌러 보세요']] },
  { key: 'signal', chapter: 0, title: '쉿 신호', hint: '종을 눌러요', doneIf: (s) => !!sig(s),
    desc: '마주치지 않고 윗집에 ‘조금만 조용히’를 전해요. 글 없이 아이콘만 가고, 누가 보냈는지는 모르게 가요.',
    targets: [['[data-guide="bell"]', '종을 눌러 보내 보세요']] },
  { key: 'complaint', chapter: 0, title: '민원 진행', hint: '민원을 눌러요',
    desc: '관리사무소에 낸 민원이 접수 → 확인 → 전달 → 답변 중 어디까지 왔는지 보여 줘요.',
    targets: [['[data-guide="rail-complaint"]', '민원을 눌러 보세요']] },
  { key: 'post', chapter: 0, title: '사이포스트', hint: '사이포스트를 눌러요',
    desc: '이웃끼리 이름 없이 묻고 답해요. ‘같은 시간에 들으셨나요?’처럼 함께 확인할 수 있어요.',
    targets: [['[data-guide="rail-post"]', '사이포스트를 눌러 보세요']] },
  { key: 'log', chapter: 0, title: '우리 집 기록', hint: '기록을 눌러요',
    desc: '날짜별로 소리 기록이 쌓여요. 상담이나 민원 때 근거로 쓸 수 있어요.',
    targets: [['[data-guide="rail-log"]', '기록을 눌러 보세요']] },
  // ② 알림 받는 월패드 — 802호
  { key: 'ring', chapter: 1, title: '조용한 알림', hint: '확인을 눌러요', doneIf: (s) => !!sig(s)?.seen,
    desc: '아래층에서 보낸 신호가 종 아이콘·불빛·짧은 소리로만 도착해요. 누가 보냈는지는 보이지 않아요.',
    targets: [['[data-guide="ack"]', '확인을 눌러 보세요']] },
  // ③ 엘리베이터 키오스크 — 7동 1층
  { key: 'kmap', chapter: 2, title: '7동 소리 지도', hint: '보고 다음', next: true,
    desc: '엘리베이터 앞 공용 화면이에요. 층마다 평균 소리만 색으로 보여 주고, 몇 호인지는 보여 주지 않아요.',
    targets: [['[data-guide="k-head"]', '']] },
  { key: 'khour', chapter: 2, title: '시간대별 우리 동', hint: '23시를 눌러요',
    desc: '시간을 고르면 건물 창문 색이 그 시간의 층별 소리로 바뀌어요.',
    targets: [['[data-guide="k-hour-5"]', '23시를 눌러 보세요']] },
  { key: 'floor', chapter: 2, title: '층 열어 보기', hint: '8층 창문을 눌러요',
    desc: '창문을 누르면 그 층이 열리며 위·아래층 평균과 함께 보여요.',
    targets: [['button[aria-label="803호"]', '8층 창문을 눌러 보세요']] },
  { key: 'enter', chapter: 2, title: '집 안으로', hint: '803호를 눌러요',
    desc: '열린 층에서 집을 누르면 창문 안으로 들어가 그 층의 저녁 모습을 보여 줘요.',
    targets: [['polygon[aria-label="803호로 들어가기"]', '803호를 눌러 보세요']] },
  { key: 'out', chapter: 2, title: '건물로 돌아오기', hint: '돌아가기를 눌러요',
    desc: '언제든 한 번에 건물 전체 화면으로 돌아와요.',
    targets: [['button[aria-label="우리 동으로"]', '돌아가기를 눌러 보세요'], ['[data-guide="dock-home"]', '우리 동을 눌러 보세요']] },
  { key: 'kfloor', chapter: 2, title: '오늘 층별', hint: '오늘 층별 → 닫기', doneOn: CLOSE,
    desc: '오늘 하루 층·시간별 소리를 표로 모아 봐요. 가장 조용했던 층과 시간도 알려 줘요.',
    targets: [[CLOSE, '다 봤으면 닫아요'], ['[data-guide="dock-floor"]', '오늘 층별을 눌러 보세요']] },
  { key: 'kpost', chapter: 2, title: '함께 묻기', hint: '사이포스트 → 닫기', doneOn: CLOSE,
    desc: '인터폰의 사이포스트 질문을 동 전체가 함께 봐요. 같은 일을 겪은 이웃이 있는지 알 수 있어요.',
    targets: [[CLOSE, '다 봤으면 닫아요'], ['[data-guide="dock-post"]', '사이포스트를 눌러 보세요']] },
  { key: 'counsel', chapter: 2, title: '상담 안내', hint: '상담 안내 → 닫기', doneOn: CLOSE,
    desc: '대화로 풀기 어려울 때 관리사무소 → 이웃사이센터 → 분쟁조정위원회 순서로 도움받을 곳을 알려 줘요.',
    targets: [[CLOSE, '다 봤으면 닫아요'], ['[data-guide="dock-counsel"]', '상담 안내를 눌러 보세요']] },
  { key: 'care', chapter: 2, title: '배려시간', hint: '배려시간 → 시간 고르기 → 함께하기', doneIf: (s) => joined(s),
    desc: '‘시험 기간이라 밤 10시엔 조용히’처럼 이유와 함께 조용한 시간을 정하고, 이웃이 함께해요.',
    targets: [['[data-guide="join"]:not([disabled])', '함께하기를 눌러 보세요'], ['[data-guide="care-card"]', '시간 하나를 골라 보세요'], ['[data-guide="dock-care"]', '배려시간을 눌러 보세요']] },
  { key: 'bubbles', chapter: 2, title: '창문마다 말풍선', hint: '확인을 눌러요', doneIf: (s, seen) => joined(s) && seen,
    desc: '함께한 집의 창문마다 말풍선이 떠서, 서로 배려하고 있다는 게 건물 전체에 보여요.',
    targets: [['[data-guide="done-ok"]', '확인을 눌러 보세요']] },
];
export const stepIndex = (key: string) => STEPS.findIndex((s) => s.key === key);
/** 홈 카드 4장이 가리키는 기능 */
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

/** 막혔을 때 ‘건너뛰기’: 그 단계의 결과를 대신 만들어 두고 넘어가요 */
export function skipStep(i: number) {
  const s = useSai.getState(), k = STEPS[i]?.key;
  if (k === 'signal' && !sig(s)) s.sendSignal('702', '잠시 조용히 부탁해요');
  else if (k === 'ring') { if (!sig(s)) s.sendSignal('702', '잠시 조용히 부탁해요'); useSai.getState().markSignalsSeen('802'); }
  else if (k === 'care' && !joined(s)) s.joinCareTime(s.careTimes[0].id, '702');
  else if (k === 'bubbles') { if (!joined(s)) s.joinCareTime(s.careTimes[0].id, '702'); markBubblesSeen(); }
  if (k) markClicked(k);
}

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
