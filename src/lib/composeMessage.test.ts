import { describe, expect, it } from 'vitest';
import { composeMessage, hasBannedWord, TIME_SLOTS, SOUNDS } from './composeMessage';
import type { SoundType, TimeSlot } from './types';

describe('composeMessage', () => {
  it('밤 · 발걸음', () => {
    expect(composeMessage('night', 'footstep')).toBe(
      '어제 밤 21:30–22:30쯤, 쿵쿵 울리는 발걸음 소리가 들려 쉬기 어려웠어요. 확인 부탁드려요.',
    );
  });
  it('저녁 · 음악', () => {
    expect(composeMessage('evening', 'music')).toBe(
      '어제 저녁 19:00–20:00쯤, 음악 · TV 소리가 들려 집중하기 어려웠어요. 확인 부탁드려요.',
    );
  });
  it('모든 조합에 금지어가 없고, 끝은 "확인 부탁드려요."', () => {
    for (const slot of Object.keys(TIME_SLOTS) as TimeSlot[]) {
      for (const sound of Object.keys(SOUNDS) as SoundType[]) {
        const m = composeMessage(slot, sound);
        expect(hasBannedWord(m)).toBe(false);
        expect(m.endsWith('확인 부탁드려요.')).toBe(true);
      }
    }
  });
});
