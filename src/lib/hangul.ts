/** 화면 키보드용 두벌식 한글 조합기 — 누른 자모를 차례로 모아 완성형 글자로 만들어요 */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const V2: Record<string, string> = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' };
const C2: Record<string, string> = { ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };

const isC = (t: string) => CHO.includes(t) && t.length === 1;
const isV = (t: string) => JUNG.includes(t) && t.length === 1;

interface Syl { cho?: string; jung: string[]; jong: string[] }

function render(s: Syl): string {
  const v = s.jung.length === 2 ? V2[s.jung.join('')] : s.jung[0];
  const j = s.jong.length === 2 ? C2[s.jong.join('')] : s.jong[0] ?? '';
  if (s.cho && v) return String.fromCharCode(0xac00 + (CHO.indexOf(s.cho) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(j));
  return (s.cho ?? '') + (v ?? '');
}

/** 자모·글자 토큰 배열 → 문자열 */
export function assemble(tokens: string[]): string {
  let out = '';
  let cur: Syl | null = null;
  const flush = () => { if (cur) out += render(cur); cur = null; };
  for (const t of tokens) {
    if (isC(t)) {
      if (!cur) cur = { cho: t, jung: [], jong: [] };
      else if (!cur.jung.length) { flush(); cur = { cho: t, jung: [], jong: [] }; }
      else if (!cur.cho) { flush(); cur = { cho: t, jung: [], jong: [] }; }
      else if (!cur.jong.length && JONG.includes(t)) cur.jong = [t];
      else if (cur.jong.length === 1 && C2[cur.jong[0] + t]) cur.jong = [cur.jong[0], t];
      else { flush(); cur = { cho: t, jung: [], jong: [] }; }
    } else if (isV(t)) {
      if (!cur) cur = { jung: [t], jong: [] };
      else if (cur.jong.length) {
        // 받침이 다음 글자의 첫소리로 넘어가요 (예: 갑 + ㅏ → 가바)
        const moved: string = cur.jong.length === 2 ? cur.jong[1] : cur.jong[0];
        cur.jong = cur.jong.length === 2 ? [cur.jong[0]] : [];
        flush(); cur = { cho: moved, jung: [t], jong: [] };
      } else if (!cur.jung.length) cur.jung = [t];
      else if (cur.jung.length === 1 && V2[cur.jung[0] + t]) cur.jung = [cur.jung[0], t];
      else { flush(); cur = { jung: [t], jong: [] }; }
    } else { flush(); out += t; }
  }
  flush();
  return out;
}

/* ───────── 말을 부드럽게 바꿔 주기 ───────── */
const RULES: [RegExp, string][] = [
  [/(정말|진짜|너무)?\s*시끄러(워요|워|웠어요|웠어|웠다|운|움|워서|워 죽겠|워요\.?)/g, '소리가 크게 들렸어요. '],
  [/시끄럽(다|네요|네|습니다|고)/g, '소리가 크게 들렸어요. '],
  [/짜증(나요|나|이 나요|이 나|납니다|나서|난다)?/g, '마음이 힘들었어요. '],
  [/(미치겠|죽겠)(어요|어|다|네요)?/g, '많이 힘들었어요. '],
  [/(제발|도대체|대체|아니\s*왜)\s*/g, ''],
  [/(맨날|매일|항상|늘)\s*/g, '요즘 자주 '],
  [/민폐/g, '불편'],
  [/(좀\s*)?조용히\s*(좀\s*)?(하세요|해요|해라|하라고|해)/g, '조금만 살펴 주시면 고마워요'],
  [/(애|아이|애들)\s*(좀\s*)?뛰지\s*(좀\s*)?(마세요|말라고|못하게 해|마)/g, '아이 발걸음을 조금만 살펴 주시면 고마워요'],
  [/(뛰지|쿵쿵대지|쿵쾅대지)\s*(좀\s*)?(마세요|말라고|마)/g, '발걸음을 조금만 살펴 주시면 고마워요'],
  [/몇\s*번을\s*말해(야)?[^.?!]*/g, '다시 한 번 부탁드려요'],
  [/(왜|뭐)\s*(이렇게|그렇게)?\s*(쿵쿵|쾅쾅)/g, '$3'],
  [/[!]{1,}/g, '.'],
  [/[?]{2,}/g, '?'],
  [/ㅡㅡ|;;|ㅗ|ㅋㅋ+|ㅎㅎ+/g, ''],
];
const POLITE_END: [RegExp, string][] = [
  [/해$/, '해 주시면 고마워요'], [/해라$/, '해 주시면 고마워요'], [/마$/, '말아 주시면 고마워요'],
  [/다$/, '어요'], [/야$/, '이에요'], [/냐$/, '나요'],
];

/** 항의 글을 ‘~해요’체의 탓하지 않는 말로 다듬어요 (규칙 기반 · 기기 안에서만 처리) */
export function soften(raw: string, closing = ' 확인 부탁드려요.'): string {
  let s = raw.trim().replace(/\s+/g, ' ');
  if (!s) return '';
  for (const [re, to] of RULES) s = s.replace(re, to);
  s = s.replace(/\s+([.,?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const sentences = s.replace(/([.?])\s*/g, '$1\n').split('\n').filter(Boolean).map((x) => {
    let t = x.replace(/[.]+$/, '').trim();
    if (!t) return '';
    if (t.endsWith('?')) return t;
    for (const [re, to] of POLITE_END) if (re.test(t)) { t = t.replace(re, to); break; }
    if (!/(요|니다|세요|까요)$/.test(t)) t += '요';
    return t + '.';
  }).filter(Boolean);
  let out = sentences.join(' ');
  if (closing && !/(부탁|고마워|고맙|감사|죄송|미안)/.test(out)) out += closing;
  return out;
}
