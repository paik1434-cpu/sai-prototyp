import { create } from 'zustand';
import { initialState, type SharedState } from './mock';
import { loadState, publish, subscribe } from './sync';
import type { Complaint, ReplyType, Step } from '../lib/types';

const REPLY_TEXT: Record<ReplyType, string> = {
  careful: '22시 이후엔 조심할게요. 알려 주셔서 고마워요.',
  notMe: '그 시간엔 집에 없었어요. 다른 곳의 소리일 수도 있어요.',
  askMore: '다른 시간도 알려 주시면 더 조심할게요.',
  sorry: '불편을 드려 정말 죄송해요. 앞으로 더 조심할게요.',
  custom: '',
};

export const nowLabel = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

interface Actions {
  submitComplaint: (c: Pick<Complaint, 'direction' | 'timeSlot' | 'timeRange' | 'soundType' | 'message'>, fromUnit: string) => string;
  review: (id: string, toUnit: string) => void;
  deliver: (id: string) => void;
  reply: (id: string, type: ReplyType, text?: string) => void;
  proposeCareTime: (label: string, range: string, purpose: string, unit: string) => void;
  acknowledge: (id: string) => void;
  skip72h: (id: string) => void;
  close: (id: string) => void;
  answerPost: (postId: string, unit: string, kind: 'heard' | 'me' | 'unsure') => void;
  askPost: (sound: string, at: string, unit: string) => void;
  sendSignal: (from: string, text: string) => boolean;
  markSignalsSeen: (to: string) => void;
  joinCareTime: (id: string, unit: string) => void;
  leaveCareTime: (id: string, unit: string) => void;
  setLaundryShift: (v: boolean) => void;
  reset: () => void;
}

type Store = SharedState & Actions;

const shared = (s: Store): SharedState => ({
  complaints: s.complaints, saiPosts: s.saiPosts, weeklyDiscomfort: s.weeklyDiscomfort,
  signals: s.signals, careTimes: s.careTimes, laundryShift: s.laundryShift, version: s.version,
});

export const useSai = create<Store>((set, get) => {
  /** 상태를 바꾸고 다른 탭에 알린다 */
  const commit = (fn: (s: SharedState) => Partial<SharedState>) => {
    set((s) => ({ ...fn(shared(s)), version: s.version + 1 }));
    publish(shared(get()));
  };
  const patchComplaint = (id: string, fn: (c: Complaint) => Complaint) =>
    commit((s) => ({ complaints: s.complaints.map((c) => (c.id === id ? fn(c) : c)) }));
  // 시연용 시계: 시나리오 시간(12/3 밤)에 맞춘 단계별 시각
  const DEMO_AT: Partial<Record<Step, string>> = { reviewed: '12/3 22:05', delivered: '12/3 22:10', replied: '12/3 22:41', escalate: '12/6 22:10', closed: '12/3 22:50' };
  const toStep = (c: Complaint, step: Step, by: Complaint['history'][number]['by']): Complaint => ({
    ...c, step, history: [...c.history.filter((h) => h.step !== step), { step, at: DEMO_AT[step] ?? nowLabel(), by }],
  });

  return {
    ...(loadState() ?? initialState()),

    submitComplaint: (input, fromUnit) => {
      const id = 'A-1203-07';
      const complaint: Complaint = {
        id, building: '7동', fromUnit, toUnit: '', ...input, step: 'received',
        history: [{ step: 'received', at: '12/3 21:42', by: '입주민' }],
      };
      commit((s) => ({ complaints: [complaint, ...s.complaints.filter((c) => c.id !== id)] }));
      return id;
    },
    review: (id, toUnit) => patchComplaint(id, (c) => ({ ...toStep(c, 'reviewed', '관리사무소'), toUnit })),
    deliver: (id) => patchComplaint(id, (c) => toStep(c, 'delivered', '관리사무소')),
    reply: (id, type, text) =>
      patchComplaint(id, (c) => ({ ...toStep(c, 'replied', '위층'), reply: { type, text: text || REPLY_TEXT[type], at: '12/3 22:41' } })),
    proposeCareTime: (label, range, purpose, unit) =>
      commit((s) => ({ careTimes: [...s.careTimes, { id: `C-${s.careTimes.length + 1}`, label, range, purpose, count: 1, joinedBy: [unit] }] })),
    acknowledge: (id) => patchComplaint(id, (c) => ({ ...c, acknowledged: true })),
    skip72h: (id) => patchComplaint(id, (c) => (c.step === 'delivered' ? toStep(c, 'escalate', '관리사무소') : c)),
    close: (id) => patchComplaint(id, (c) => toStep(c, 'closed', '관리사무소')),

    answerPost: (postId, unit, kind) =>
      commit((s) => ({
        saiPosts: s.saiPosts.map((p) =>
          p.id !== postId || p.answeredBy.includes(unit)
            ? p
            : { ...p, responses: { ...p.responses, [kind]: p.responses[kind] + 1 }, answeredBy: [...p.answeredBy, unit] },
        ),
      })),
    askPost: (sound, at, unit) =>
      commit((s) => ({
        saiPosts: [
          { id: `P-${String(s.saiPosts.length + 1).padStart(2, '0')}`, at, sound, where: '7동 · 2호 라인',
            responses: { heard: 0, me: 0, unsure: 0 }, answeredBy: [unit] },
          ...s.saiPosts,
        ],
      })),
    sendSignal: (from, text) => {
      const to = from === '702' ? '802' : '802';
      const recent = get().signals.find((x) => x.to === to);
      if (recent && !recent.seen) return false; // 확인하기 전엔 다시 보내지 않음 (연속 신호 제한)
      commit((s) => ({ signals: [{ id: `S-${s.version}`, to, text, at: '22:45', seen: false }, ...s.signals] }));
      return true;
    },
    markSignalsSeen: (to) =>
      commit((s) => ({ signals: s.signals.map((x) => (x.to === to ? { ...x, seen: true } : x)) })),
    joinCareTime: (id, unit) =>
      commit((s) => ({
        careTimes: s.careTimes.map((c) =>
          c.id !== id || c.joinedBy.includes(unit) ? c : { ...c, count: c.count + 1, joinedBy: [...c.joinedBy, unit] },
        ),
      })),
    leaveCareTime: (id, unit) =>
      commit((s) => ({
        careTimes: s.careTimes.map((c) =>
          c.id !== id || !c.joinedBy.includes(unit) ? c : { ...c, count: Math.max(0, c.count - 1), joinedBy: c.joinedBy.filter((u) => u !== unit) },
        ),
      })),
    setLaundryShift: (v) => commit(() => ({ laundryShift: v })),
    reset: () => {
      const fresh = initialState();
      set({ ...fresh, version: get().version + 1 });
      publish(shared(get()));
    },
  };
});

// 다른 탭에서 바뀐 상태를 받는다
if (typeof window !== 'undefined') {
  subscribe((incoming) => useSai.setState(incoming));
}

export const useComplaint = (id = 'A-1203-07') => useSai((s) => s.complaints.find((c) => c.id === id));
