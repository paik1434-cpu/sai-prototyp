import { Component, type ReactNode } from 'react';
import { clearSaved } from '../store/sync';

/** 어떤 화면에서 오류가 나도 하얀 화면 대신 ‘다시 열기’ 안내를 보여 줘요 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) { console.error('[sai] 화면 오류', err); }
  render() {
    if (!this.state.err) return this.props.children;
    const restart = () => { clearSaved(); location.hash = '#/'; location.reload(); };
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#07080d] p-8 text-center text-white">
        <p className="text-[28px] font-bold">화면을 다시 불러올게요</p>
        <p className="max-w-[520px] text-[17px] leading-relaxed text-white/65">예전에 열어 둔 시연 기록이 지금 버전과 맞지 않을 수 있어요. 아래 버튼을 누르면 시연 기록을 처음 상태로 돌리고 다시 열어요.</p>
        <button onClick={restart} className="rounded-full bg-gradient-to-r from-[#F7A8E0] via-[#B99CF7] to-[#7AA7F7] px-8 py-4 text-[20px] font-bold text-[#0E0F11]">처음 상태로 다시 열기</button>
        <p className="max-w-[520px] text-[14px] text-white/35">{String(this.state.err.message).slice(0, 160)}</p>
      </div>
    );
  }
}
