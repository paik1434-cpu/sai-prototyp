import { useEffect, useRef } from 'react';
import type { NavigateFunction } from 'react-router-dom';

/**
 * '이전 화면' 단계 관리: 화면 안에서 열린 것(시트 · 집 화면 · 탭)이 뒤로가기를 먼저 받아요.
 * 아무것도 없으면 브라우저 기록으로 돌아가고, 기록도 없으면 메인 홈으로 가요.
 */
const stack: { current: () => void }[] = [];

export function useBackHandler(active: boolean, fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const entry = { get current() { return ref.current; } };
    stack.push(entry);
    return () => { const i = stack.indexOf(entry); if (i >= 0) stack.splice(i, 1); };
  }, [active]);
}

export function goBack(navigate: NavigateFunction) {
  const top = stack[stack.length - 1];
  if (top) { top.current(); return; }
  if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) navigate(-1);
  else navigate('/');
}
