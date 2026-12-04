import type { SoundType, TimeSlot, Direction } from './types';

export const TIME_SLOTS: Record<TimeSlot, { label: string; hours: string; day: string; range: string; effect: string }> = {
  evening: { label: '저녁', hours: '18–21시', day: '어제 저녁', range: '19:00–20:00', effect: '집중하기 어려웠어요' },
  night: { label: '밤', hours: '21–24시', day: '어제 밤', range: '21:30–22:30', effect: '쉬기 어려웠어요' },
  dawn: { label: '새벽', hours: '0–6시', day: '오늘 새벽', range: '01:00–01:30', effect: '잠들기 어려웠어요' },
};

export const SOUNDS: Record<SoundType, { label: string; phrase: string; short: string }> = {
  footstep: { label: '발걸음', phrase: '쿵쿵 울리는 발걸음 소리', short: '발걸음' },
  furniture: { label: '가구', phrase: '가구를 끄는 소리', short: '가구' },
  music: { label: '음악 · TV', phrase: '음악 · TV 소리', short: '음악' },
  etc: { label: '기타', phrase: '생활 소리', short: '기타' },
};

export const DIRECTIONS: Record<Direction, string> = { up: '위층', side: '옆집', unknown: '모름' };

export const BANNED_WORDS = ['시끄럽', '매일', '항상', '민폐', '맨날', '도대체', '제발', '짜증'];

/** 6-2 문장 다듬기: 선택값만으로 비난 없이 사실만 담은 문장을 만든다. */
export function composeMessage(slot: TimeSlot, sound: SoundType): string {
  const t = TIME_SLOTS[slot];
  const s = SOUNDS[sound];
  return `${t.day} ${t.range}쯤, ${s.phrase}가 들려 ${t.effect}. 확인 부탁드려요.`;
}

export function composeTimeRange(slot: TimeSlot): string {
  const t = TIME_SLOTS[slot];
  const prefix = slot === 'dawn' ? '새벽' : '어제';
  return `${prefix} ${t.range.replace('–', ' – ')}`;
}

export function hasBannedWord(text: string): boolean {
  return BANNED_WORDS.some((w) => text.includes(w));
}
