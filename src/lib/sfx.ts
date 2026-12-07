/**
 * 효과음: 파일 없이 WebAudio 로 합성해요(라이선스 걱정 없음, 용량 0).
 * 버튼에 data-sfx="open|back|send|select|none" 을 붙이면 그 소리, 없으면 기본 'tap'.
 * 주소에 ?sound=0 을 붙이면 꺼져요.
 */
export type Sfx = 'tap' | 'select' | 'open' | 'back' | 'send' | 'zoom' | 'bell' | 'pop';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const muted = () => /[?&]sound=0/.test(location.hash + location.search);

function ac() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.32;
    // 살짝 울리는 유리 느낌: 짧은 딜레이 피드백
    const delay = ctx.createDelay(); delay.delayTime.value = 0.085;
    const fb = ctx.createGain(); fb.gain.value = 0.22;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    master.connect(ctx.destination);
    master.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine', glide?: number) {
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g); g.connect(master!); o.start(at); o.stop(at + dur + 0.02);
}

function noise(at: number, dur: number, vol: number, from: number, to: number) {
  const c = ac(), len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f); f.connect(g); g.connect(master!); s.start(at);
}

export function play(kind: Sfx) {
  if (muted()) return;
  try {
    const t = ac().currentTime + 0.005;
    switch (kind) {
      case 'tap': // 부드러운 유리 톡
        tone(2400, t, 0.05, 0.16, 'sine', 1500); noise(t, 0.025, 0.08, 4000, 2000); break;
      case 'select':
        tone(1320, t, 0.07, 0.14, 'triangle'); tone(1980, t + 0.03, 0.09, 0.08); break;
      case 'open': // 올라가는 두 음 차임
        tone(784, t, 0.22, 0.16, 'sine'); tone(1175, t + 0.07, 0.3, 0.14, 'sine'); tone(2350, t + 0.07, 0.18, 0.04, 'sine'); break;
      case 'back':
        tone(1175, t, 0.16, 0.13, 'sine'); tone(784, t + 0.06, 0.22, 0.12, 'sine'); break;
      case 'send': // 휙 + 맑은 종
        noise(t, 0.28, 0.12, 600, 5000); tone(1568, t + 0.16, 0.45, 0.13); tone(2093, t + 0.22, 0.5, 0.08); break;
      case 'bell': // 띠링: 반짝이는 두 번 울림
        [0, 0.32].forEach((d) => { tone(1760, t + d, 0.9, 0.14); tone(2637, t + d + 0.04, 0.8, 0.08); tone(3520, t + d + 0.08, 0.5, 0.04); }); break;
      case 'pop': // 말풍선 톡
        tone(880, t, 0.08, 0.12, 'sine', 1760); break;
      case 'zoom': // 줌인할 때 낮게 깔리는 숨
        noise(t, 0.9, 0.09, 250, 1800); tone(196, t, 0.9, 0.07, 'sine', 392); break;
    }
  } catch { /* 소리를 못 내는 환경은 조용히 넘어가요 */ }
}

/** 전역: 모든 버튼에 기본 효과음 */
export function installSfx() {
  document.addEventListener('pointerdown', (e) => {
    const el = (e.target as HTMLElement | null)?.closest('button, [role="button"], a');
    if (!el || (el as HTMLButtonElement).disabled) return;
    const k = el.getAttribute('data-sfx');
    if (k === 'none') return;
    play((k as Sfx) || (el.getAttribute('role') === 'tab' || el.getAttribute('role') === 'radio' ? 'select' : 'tap'));
  }, { capture: true });
  // 스포트라이트 카드(21st.dev 'Spotlight Card' 패턴): 포인터 위치를 CSS 변수로
  document.addEventListener('pointermove', (e) => {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.spot');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, { passive: true });
}
