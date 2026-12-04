export type Step = 'received' | 'reviewed' | 'delivered' | 'replied' | 'closed' | 'escalate';
export type Direction = 'up' | 'side' | 'unknown';
export type TimeSlot = 'evening' | 'night' | 'dawn';
export type SoundType = 'footstep' | 'furniture' | 'music' | 'etc';
export type ReplyType = 'careful' | 'notMe' | 'askMore' | 'sorry' | 'custom';

export interface Complaint {
  id: string;
  building: string;
  fromUnit: string; // 받는 쪽 화면에는 절대 노출 금지
  toUnit: string;
  direction: Direction;
  timeSlot: TimeSlot;
  timeRange: string;
  soundType: SoundType;
  message: string;
  step: Step;
  history: { step: Step; at: string; by: '입주민' | '관리사무소' | '위층' }[];
  reply?: { type: ReplyType; text: string; at: string };
  acknowledged?: boolean;
}

export interface SaiPost {
  id: string;
  at: string;
  sound: string;
  where: string; // "7동 · 2호 라인"
  responses: { heard: number; me: number; unsure: number };
  answeredBy: string[]; // 응답한 세대 (중복 방지용, 화면에 표시하지 않음)
}

export interface CareSignal {
  id: string;
  to: string;
  text: string;
  at: string;
  seen: boolean;
}

export interface CareTime {
  id: string;
  label: string;
  range: string;
  purpose: string;
  count: number;
  joinedBy: string[];
}
