import type { CareSignal, CareTime, Complaint, SaiPost } from '../lib/types';

export interface SharedState {
  complaints: Complaint[];
  saiPosts: SaiPost[];
  weeklyDiscomfort: Record<string, number>;
  signals: CareSignal[];
  careTimes: CareTime[];
  laundryShift: boolean;
  version: number;
}

export const initialState = (): SharedState => ({
  complaints: [
    {
      id: 'A-1203-07', building: '7동', fromUnit: '702', toUnit: '802',
      direction: 'up', timeSlot: 'night', timeRange: '어제 21:30 – 22:30', soundType: 'footstep',
      message: '어제 밤 21:30–22:30쯤, 쿵쿵 울리는 발걸음 소리가 들려 쉬기 어려웠어요. 확인 부탁드려요.',
      step: 'received', history: [{ step: 'received', at: '12/3 21:42', by: '입주민' }],
    },
    {
      id: 'A-1203-05', building: '7동', fromUnit: '701', toUnit: '801',
      direction: 'up', timeSlot: 'evening', timeRange: '어제 19:00 – 20:00', soundType: 'music',
      message: '어제 저녁 19:00–20:00쯤, 음악 · TV 소리가 들려 집중하기 어려웠어요. 확인 부탁드려요.',
      step: 'reviewed', history: [
        { step: 'received', at: '12/3 20:12', by: '입주민' },
        { step: 'reviewed', at: '12/3 20:40', by: '관리사무소' },
      ],
    },
    {
      id: 'A-1202-11', building: '8동', fromUnit: '504', toUnit: '604',
      direction: 'up', timeSlot: 'dawn', timeRange: '새벽 01:00 – 01:30', soundType: 'furniture',
      message: '오늘 새벽 01:00–01:30쯤, 가구를 끄는 소리가 들려 잠들기 어려웠어요. 확인 부탁드려요.',
      step: 'replied', history: [
        { step: 'received', at: '12/2 01:50', by: '입주민' },
        { step: 'reviewed', at: '12/2 09:10', by: '관리사무소' },
        { step: 'delivered', at: '12/2 09:12', by: '관리사무소' },
        { step: 'replied', at: '12/2 19:30', by: '위층' },
      ],
      reply: { type: 'careful', text: '늦은 시간엔 의자 소리를 조심할게요.', at: '12/2 19:30' },
    },
    {
      id: 'A-1202-03', building: '7동', fromUnit: '602', toUnit: '702',
      direction: 'up', timeSlot: 'evening', timeRange: '그제 20:00 – 21:00', soundType: 'furniture',
      message: '그제 저녁 20:00–21:00쯤, 의자를 끄는 소리가 들려 쉬기 어려웠어요. 확인 부탁드려요.',
      step: 'delivered', history: [
        { step: 'received', at: '12/2 21:05', by: '입주민' },
        { step: 'reviewed', at: '12/3 09:20', by: '관리사무소' },
        { step: 'delivered', at: '12/3 09:22', by: '관리사무소' },
      ],
    },
  ],
  saiPosts: [
    { id: 'P-01', at: '21:40', sound: '쿵 소리', where: '7동 · 2호 라인', responses: { heard: 2, me: 1, unsure: 0 }, answeredBy: [] },
    { id: 'P-02', at: '07:10', sound: '드르륵 끄는 소리', where: '7동 · 3호 라인', responses: { heard: 1, me: 0, unsure: 2 }, answeredBy: [] },
  ],
  weeklyDiscomfort: { '18': 1, '19': 1, '20': 2, '21': 5, '22': 4, '23': 1 },
  signals: [],
  careTimes: [
    { id: 'C-1', label: '밤 10~11시', range: '22:00–23:00', purpose: '수험생이 있어 밤에는 조용히 해 주세요', count: 9, joinedBy: [] },
    { id: 'C-2', label: '오후 2~3시', range: '14:00–15:00', purpose: '아기가 낮잠 자는 시간이에요', count: 4, joinedBy: [] },
    { id: 'C-3', label: '아침 7시 전', range: '05:00–07:00', purpose: '교대 근무라 이른 아침엔 자고 있어요', count: 6, joinedBy: [] },
  ],
  laundryShift: false,
  version: 0,
});

/* ---------- 정적 센서 목업 (dB · 시간대) — 소리는 저장하지 않고 크기만 ---------- */

/** 7동 층별 평균 dB (세대 비공개, 층 평균) — 오늘 밤 21–23시 */
export const FLOOR_DB: Record<number, number[]> = {
  // 층: [18,19,20,21,22,23]시 평균
  12: [33, 34, 35, 36, 34, 31],
  11: [35, 36, 38, 37, 35, 32],
  10: [34, 35, 37, 39, 36, 32],
  9: [36, 38, 41, 43, 40, 34],
  8: [38, 41, 46, 52, 49, 37],
  7: [35, 37, 39, 44, 42, 34],
  6: [34, 36, 38, 40, 37, 33],
  5: [33, 35, 36, 37, 35, 31],
  4: [36, 37, 40, 41, 38, 33],
  3: [34, 35, 37, 38, 36, 32],
  2: [33, 34, 35, 36, 34, 31],
};
export const FLOOR_HOURS = [18, 19, 20, 21, 22, 23];

export type Room = 'living' | 'kids' | 'kitchen' | 'master';
export const ROOM_LABEL: Record<Room, string> = { living: '거실', kids: '아이방', kitchen: '주방', master: '안방' };

/** 세대별 방 dB, 시간대(18~23시) */
export const HOME_DB: Record<string, Record<Room, number[]>> = {
  '802': {
    living: [42, 46, 51, 58, 49, 36],
    kids: [40, 44, 47, 53, 41, 33],
    kitchen: [44, 47, 39, 37, 35, 32],
    master: [33, 34, 35, 38, 36, 31],
  },
  '702': {
    living: [34, 36, 39, 47, 44, 32],
    kids: [32, 34, 37, 45, 40, 31],
    kitchen: [36, 35, 34, 34, 33, 31],
    master: [31, 32, 33, 36, 35, 30],
  },
  '703': {
    living: [33, 35, 38, 42, 38, 31],
    kids: [31, 33, 35, 37, 34, 30],
    kitchen: [35, 36, 34, 33, 32, 30],
    master: [30, 31, 32, 35, 33, 29],
  },
};

/** 24시간 우리 집 dB (최고값) */
export const DAY_DB: Record<string, number[]> = {
  '802': [31, 30, 30, 29, 29, 30, 34, 41, 44, 38, 36, 37, 40, 39, 37, 38, 45, 47, 46, 49, 51, 58, 49, 36],
  '702': [30, 29, 29, 28, 28, 29, 31, 35, 37, 34, 33, 33, 35, 34, 33, 34, 37, 38, 37, 39, 39, 47, 44, 32],
  '703': [29, 29, 28, 28, 28, 29, 30, 33, 35, 33, 32, 32, 33, 33, 32, 33, 35, 36, 35, 37, 38, 42, 38, 31],
};

export const THRESHOLD = 39; // 기준 dB (주간 43 / 야간 39 · 공동주택 층간소음 기준 참고)

export const UNIT_INFO: Record<string, { role: string; persona: string; floor: '8F' | '7F' }> = {
  '802': { role: '위층', persona: '먼저 다가가는 위층', floor: '8F' },
  '702': { role: '아랫집', persona: '무작정 기다리는 아랫집', floor: '7F' },
  '703': { role: '옆집', persona: '혼자 기록하는 이웃', floor: '7F' },
};
