import { useEffect, useState } from 'react';
import { useSai } from '../store/useSaiStore';

/**
 * 기기별 튜토리얼 → 자유롭게 둘러보기 → [다음]으로 다음 기기.
 * 각 기기에 들어가면 먼저 기능을 하나씩 짚으며 설명하고(그동안 화면은 잠깐 잠가요),
 * 설명이 끝나면 마음대로 눌러 볼 수 있어요. 아래 바의 [다음]을 누르면 다음 기기 UI와 그 튜토리얼이 시작돼요.
 * 3장: ① 우리 집 인터폰(개인) ② 알림 받는 월패드(개인) ③ 엘리베이터 키오스크(공용)
 */
export type Step = {
  key: string; chapter: 0 | 1 | 2;
  /** 기능 이름 */
  title: string;
  /** 무엇이고 왜 있는지 (한두 줄) */
  desc: string;
  /** 짚을 곳 */
  target: string;
};
export const CHAPTERS = [
  { device: '우리 집 인터폰', short: '인터폰', scope: '개인' as const, path: '/show/intercom/702', sub: '우리 집에 들린 소리를 보고, 조용히 알려요' },
  { device: '알림 받는 월패드', short: '월패드', scope: '개인' as const, path: '/intercom/802', sub: '윗집에는 신호가 아이콘으로만 도착해요' },
  { device: '엘리베이터 키오스크', short: '키오스크', scope: '공용' as const, path: '/show/kiosk', sub: '우리 동 모두가 함께 보는 화면' },
];
const sig = (s: ReturnType<typeof useSai.getState>) => s.signals.find((x) => x.to === '802');

export const STEPS: Step[] = [
  // ① 우리 집 인터폰 — 702호 거실 벽
  { key: 'room', chapter: 0, title: '방마다 들린 소리', target: '[data-guide="room-tabs"]',
    desc: '집 안 방마다 들린 소리 크기(dB)예요. 방을 누르면 평면과 숫자가 그 방 기준으로 바뀌어요.' },
  { key: 'gauge', chapter: 0, title: '소리 크기와 방향', target: '[data-guide="gauge"]',
    desc: '지금 소리가 기준보다 큰지, 위·옆 어느 쪽에서 왔는지 알려 줘요. 소리는 남기지 않고 숫자(dB)만 남아요.' },
  { key: 'hour', chapter: 0, title: '시간대별 소리', target: '[data-guide="ic-hours"]',
    desc: '저녁 6시부터 밤 11시까지 언제 소리가 컸는지 봐요. 막대를 누르면 그 시간으로 바뀌어요.' },
  { key: 'bldg', chapter: 0, title: '우리 집 · 우리 동', target: '[data-guide="scene-building"]',
    desc: '‘우리 동’을 누르면 위·아래층 평균과 나란히 비교해요. 어느 집인지는 보여 주지 않아요.' },
  { key: 'signal', chapter: 0, title: '쉿 신호', target: '[data-guide="bell"]',
    desc: '마주치지 않고 윗집에 ‘조금만 조용히’를 전해요. 글 없이 아이콘만, 누가 보냈는지 모르게 가요.' },
  { key: 'complaint', chapter: 0, title: '민원', target: '[data-guide="rail-complaint"]',
    desc: '관리사무소에 낸 민원이 접수 → 확인 → 전달 → 답변 중 어디까지 왔는지 보여 줘요.' },
  { key: 'post', chapter: 0, title: '사이포스트', target: '[data-guide="rail-post"]',
    desc: '이웃끼리 이름 없이 묻고 답해요. ‘같은 시간에 들으셨나요?’처럼 함께 확인할 수 있어요.' },
  { key: 'log', chapter: 0, title: '기록', target: '[data-guide="rail-log"]',
    desc: '날짜별로 소리 기록이 쌓여요. 상담이나 민원 때 근거로 쓸 수 있어요.' },
  // ② 알림 받는 월패드 — 802호
  { key: 'ring', chapter: 1, title: '조용한 알림', target: '[data-guide="ack"]',
    desc: '아래층에서 보낸 쉿 신호가 종 아이콘·불빛·짧은 소리로만 도착해요. 누가 보냈는지는 보이지 않아요. 확인을 누르면 사라져요.' },
  // ③ 엘리베이터 키오스크 — 7동 1층
  { key: 'kmap', chapter: 2, title: '7동 소리 지도', target: '[data-guide="k-head"]',
    desc: '엘리베이터 앞 공용 화면이에요. 층마다 평균 소리만 색으로 보여 주고, 몇 호인지는 보여 주지 않아요.' },
  { key: 'khour', chapter: 2, title: '시간대별 우리 동', target: '[data-guide="k-hours"]',
    desc: '시간을 고르면 창문 색이 그 시간의 층별 소리로 바뀌어요.' },
  { key: 'floor', chapter: 2, title: '층 열어 보기', target: 'button[aria-label="803호"]',
    desc: '창문을 누르면 그 층이 열려요. 열린 층에서 집을 누르면 창문 안으로 들어가 볼 수 있어요.' },
  { key: 'kfloor', chapter: 2, title: '오늘 층별', target: '[data-guide="dock-floor"]',
    desc: '오늘 하루 층·시간별 소리를 표로 모아 봐요. 가장 조용했던 층과 시간도 알려 줘요.' },
  { key: 'kpost', chapter: 2, title: '함께 묻기', target: '[data-guide="dock-post"]',
    desc: '인터폰의 사이포스트 질문을 동 전체가 함께 봐요. 같은 일을 겪은 이웃이 있는지 알 수 있어요.' },
  { key: 'care', chapter: 2, title: '배려시간', target: '[data-guide="dock-care"]',
    desc: '‘시험 기간이라 밤 10시엔 조용히’처럼 이유와 함께 조용한 시간을 정하고, 이웃이 함께해요.' },
  { key: 'bubbles', chapter: 2, title: '창문마다 말풍선', target: 'button[aria-label="703호"]',
    desc: '배려시간에 함께하면 그 집 창문마다 말풍선이 떠서, 서로 배려하고 있다는 게 건물 전체에 보여요.' },
  { key: 'counsel', chapter: 2, title: '상담 안내', target: '[data-guide="dock-counsel"]',
    desc: '대화로 풀기 어려울 때 관리사무소 → 이웃사이센터 → 분쟁조정위원회 순서로 도움받을 곳을 알려 줘요.' },
];
export const stepIndex = (key: string) => STEPS.findIndex((s) => s.key === key);
export const chSteps = (c: number) => STEPS.map((s, i) => [s, i] as const).filter(([s]) => s.chapter === c);
/** 홈 카드 4장이 가리키는 기능 */
export const HIGHLIGHTS = ['signal', 'ring', 'care', 'bubbles'].map(stepIndex);

const KEY = 'sai-guide', SEEN = 'sai-guide-seen', CH = 'sai-guide-ch';
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());
const ss = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* 무시 */ } },
};
const seenKeys = (): string[] => { try { return JSON.parse(ss.get(SEEN) ?? '[]'); } catch { return []; } };

export const guideOn = () => ss.get(KEY) === '1';
export function setGuide(v: boolean) { ss.set(KEY, v ? '1' : '0'); ping(); }
/** 지금 설명을 봤어요 → 다음 설명 */
export function markSeen(key: string) { const c = seenKeys(); if (!c.includes(key)) { ss.set(SEEN, JSON.stringify([...c, key])); ping(); } }
/** 이 기기 설명을 다 건너뛰고 바로 둘러보기 */
export function skipChapter(c: number) { ss.set(SEEN, JSON.stringify([...new Set([...seenKeys(), ...chSteps(c).map(([s]) => s.key)])])); ping(); }
/** 이 기기 설명을 처음부터 다시 */
export function replayChapter(c: number) { const ks = chSteps(c).map(([s]) => s.key); ss.set(SEEN, JSON.stringify(seenKeys().filter((k) => !ks.includes(k)))); ping(); }

/** c장으로 가요: 월패드는 울리는 신호가 있어야 보여서, 없으면 하나 만들어 둬요 */
export function enterChapter(c: number) {
  ss.set(CH, String(c));
  if (c === 1) { const s = useSai.getState(), x = sig(s); if (!x || x.seen) s.sendSignal('702', '잠시 조용히 부탁해요'); }
  try { if (c === 2) sessionStorage.removeItem('sai-fly'); } catch { /* 무시 */ } // 키오스크는 날아 들어오는 장면부터
  setGuide(true);
  return CHAPTERS[c].path;
}

/** 지금 장 · 지금 설명(cur, 없으면 -1 = 자유롭게 둘러보기) */
export function useGuide() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  useSai(); // 상태가 바뀌면 다시 그려요
  const chapter = Math.min(Math.max(Number(ss.get(CH) ?? 0) || 0, 0), CHAPTERS.length - 1);
  const seen = seenKeys();
  const done = STEPS.map((s) => seen.includes(s.key));
  const cur = STEPS.findIndex((s, i) => s.chapter === chapter && !done[i]);
  const free = cur === -1;
  return { on: guideOn(), done, chapter, cur, free, last: chapter === CHAPTERS.length - 1, all: free && chapter === CHAPTERS.length - 1 };
}

/** k번째 설명부터 시연 (0 = 처음부터): 앞 장의 설명은 본 것으로 두고 그 기기로 가요 */
export function prepareStep(k: number) {
  useSai.getState().reset();
  const c = STEPS[k].chapter;
  ss.set(SEEN, JSON.stringify(STEPS.slice(0, k).map((x) => x.key)));
  try { sessionStorage.removeItem('sai-fly'); } catch { /* 무시 */ }
  return enterChapter(c);
}

/** 이전 설명으로 */
export function unsee(key: string) { ss.set(SEEN, JSON.stringify(seenKeys().filter((k) => k !== key))); ping(); }
