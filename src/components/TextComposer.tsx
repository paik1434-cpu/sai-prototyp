import { motion } from 'framer-motion';
import { ArrowBigUp, Delete, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { assemble, soften } from '../lib/hangul';
import { play } from '../lib/sfx';

const ROWS = [
  ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
  ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'],
];
const SHIFT: Record<string, string> = { ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' };
const NUMS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ':', '~'];

/**
 * 화면 키보드로 직접 쓰는 글쓰기 시트.
 * 위에는 추천 문장(누르면 바로 들어가요), 아래는 두벌식 키보드.
 * soften=true 면 보내기 전에 ‘이렇게 다듬어서 전해요’ 미리보기를 보여 줘요.
 */
export function TextComposer({ title, placeholder, suggestions, onDone, onClose, gentle = true, compact = false, doneLabel = '보내기', closing }: {
  title: string; placeholder: string; suggestions: string[]; onDone: (text: string) => void; onClose: () => void;
  gentle?: boolean; compact?: boolean; doneLabel?: string; closing?: string;
}) {
  const [tokens, setTokens] = useState<string[]>([]);
  const [shift, setShift] = useState(false);
  const text = useMemo(() => assemble(tokens), [tokens]);
  const nice = useMemo(() => (gentle ? soften(text, closing) : text.trim()), [text, gentle, closing]);
  const changed = gentle && text.trim() && nice !== text.trim();
  const k = compact ? 0.7 : 1; // 인터폰(가로)에서는 조금 작게
  const px = (v: number) => Math.round(v * k);

  const press = (t: string) => { setTokens((x) => [...x, shift && SHIFT[t] ? SHIFT[t] : t]); if (shift) setShift(false); };
  const back = () => setTokens((x) => x.slice(0, -1));
  const addSentence = (s: string) => setTokens((x) => [...x, ...(x.length && !/\s$/.test(assemble(x)) ? [' '] : []), ...s.split('')]);

  const Key = ({ label, onPress, w = 1, tone = 'key' }: { label: React.ReactNode; onPress: () => void; w?: number; tone?: 'key' | 'fn' | 'go' }) => (
    <motion.button type="button" whileTap={{ scale: 0.9 }} onPointerDown={(e) => { e.preventDefault(); onPress(); }}
      className={`flex items-center justify-center rounded-[18px] font-bold ${tone === 'go' ? 'bg-[#C9B8F5] text-[#0E0F11]' : tone === 'fn' ? 'bg-white/[0.16]' : 'bg-white/[0.09]'}`}
      style={{ flex: w, height: px(92), fontSize: px(38) }}>{label}</motion.button>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 flex flex-col justify-end bg-black/55" onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        onClick={(e) => e.stopPropagation()} className="rounded-t-[48px] border-t border-white/15 bg-[#11131b] text-white" style={{ padding: px(32) }}>
        <div className="flex items-center justify-between">
          <p className="font-bold" style={{ fontSize: px(34) }}>{title}</p>
          <button data-sfx="back" onClick={onClose} aria-label="닫기" className="flex items-center justify-center rounded-full bg-white/10" style={{ width: px(72), height: px(72) }}><X size={px(34)} /></button>
        </div>

        {/* 쓴 글 */}
        {/* 쓴 글 — 실제 입력칸이라 PC 키보드(한글 입력)로도, 아래 화면 키보드로도 쓸 수 있어요 */}
        <textarea autoFocus value={text} placeholder={placeholder} rows={2} aria-label={title}
          onChange={(e) => setTokens(Array.from(e.target.value))}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (nice) onDone(nice); } }}
          className="mt-4 w-full resize-none rounded-[28px] border border-white/20 bg-black/40 leading-snug text-white outline-none placeholder:text-white/35 focus:border-[#C9B8F5]/70"
          style={{ padding: px(24), minHeight: px(130), fontSize: px(36) }} />

        {/* 다듬은 문장 미리보기 */}
        {changed && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex items-start gap-3 rounded-[24px] bg-[#C9B8F5]/12 text-[#E4DAFF]" style={{ padding: px(20), fontSize: px(30) }}>
            <Sparkles className="mt-1 shrink-0 text-[#C9B8F5]" size={px(32)} />
            <p><b className="text-[#C9B8F5]">이렇게 다듬어서 전해요 · </b>{nice}</p>
          </motion.div>
        )}

        {/* 추천 문장 */}
        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
          {suggestions.map((s) => (
            <motion.button key={s} whileTap={{ scale: 0.94 }} onClick={() => { addSentence(s); play('tap'); }}
              className="shrink-0 whitespace-nowrap rounded-full border border-[#C9B8F5]/50 bg-[#C9B8F5]/10 font-bold text-[#E4DAFF]" style={{ padding: `${px(16)}px ${px(26)}px`, fontSize: px(28) }}>
              {s}
            </motion.button>
          ))}
        </div>

        {/* 키보드 */}
        <div className="mt-4 flex flex-col" style={{ gap: px(10) }}>
          <div className="flex" style={{ gap: px(8) }}>{NUMS.map((n) => <Key key={n} label={n} onPress={() => press(n)} tone="fn" />)}</div>
          {ROWS.map((row, i) => (
            <div key={i} className="flex" style={{ gap: px(8), padding: `0 ${i === 1 ? px(40) : 0}px` }}>
              {i === 2 && <Key label={<ArrowBigUp size={px(40)} fill={shift ? 'currentColor' : 'none'} />} onPress={() => setShift((v) => !v)} w={1.5} tone="fn" />}
              {row.map((t) => <Key key={t} label={shift && SHIFT[t] ? SHIFT[t] : t} onPress={() => press(t)} />)}
              {i === 2 && <Key label={<Delete size={px(40)} />} onPress={back} w={1.5} tone="fn" />}
            </div>
          ))}
          <div className="flex" style={{ gap: px(8) }}>
            <Key label="," onPress={() => press(',')} tone="fn" />
            <Key label="띄어쓰기" onPress={() => press(' ')} w={5} />
            <Key label="." onPress={() => press('.')} tone="fn" />
            <Key label="?" onPress={() => press('?')} tone="fn" />
            <Key label={doneLabel} onPress={() => { if (nice) { onDone(nice); } }} w={2.4} tone="go" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
