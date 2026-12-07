import { AnimatePresence, motion } from 'framer-motion';
import { BellOff, BellRing, Check, EyeOff, Moon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useSai } from '../store/useSaiStore';
import { play } from '../lib/sfx';
import { SaiMark } from './SaiLogo';

/**
 * 윗집(802) 거실 월패드 — 홍보 영상 05 장면.
 * 아랫집이 인터폰에서 ‘신호’를 누르면 글 없이 🔔 아이콘과 퍼지는 링, 띠링 소리만 떠요.
 * 다른 탭(702 인터폰)에서 보낸 신호도 실시간으로 받아요.
 */
export function UpstairsPad() {
  const signal = useSai((s) => s.signals.find((x) => x.to === '802' && !x.seen));
  const seen = useSai((s) => s.markSignalsSeen);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (signal && signal.id !== last.current) { last.current = signal.id; play('bell'); }
  }, [signal]);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#0b0c12] text-white">
      {/* 배경: 이미지 없이 그라데이션만 (저사양 PC에서도 가벼워요) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_45%,#2a2346,#0b0c12_75%)]" />
      <header className="relative flex items-center justify-between px-10 pt-8">
        <span className="flex items-center gap-3 text-[22px] font-bold"><SaiMark size={48} animate={false} /> 802</span>
        <span className="num text-[44px] font-bold">22:45</span>
      </header>

      <div className="relative flex flex-1 flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {signal ? (
            <motion.div key="ring" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="flex flex-col items-center">
              <div className="relative flex h-[300px] w-[300px] items-center justify-center">
                {[0, 0.6, 1.2].map((d) => (
                  <motion.span key={d} className="absolute inset-0 rounded-full border-[6px] border-[#C9B8F5]"
                    initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 1.8, delay: d, repeat: Infinity, ease: 'easeOut' }} />
                ))}
                <motion.div className="flex h-[220px] w-[220px] items-center justify-center rounded-full bg-[#C9B8F5] text-[#0E0F11] shadow-[0_0_80px_#C9B8F5aa]"
                  animate={{ rotate: [0, -14, 12, -8, 6, 0] }} transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.1 }}>
                  <BellRing size={120} strokeWidth={2.2} />
                </motion.div>
              </div>
              <div className="mt-24 flex items-center gap-3 rounded-full bg-white/10 px-6 py-3 text-[26px] font-bold">
                <Moon size={28} className="text-[#C9B8F5]" /> 쉿 <span className="text-white/40">·</span> <EyeOff size={24} className="text-white/60" /> <span className="text-white/60">익명</span>
              </div>
              <motion.button whileTap={{ scale: 0.94 }} onClick={() => seen('802')} data-guide="ack" data-sfx="select"
                className="mt-8 flex items-center gap-3 rounded-full bg-white px-12 py-5 text-[30px] font-bold text-[#0E0F11]">
                <Check size={32} strokeWidth={3} /> 확인
              </motion.button>
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center text-white/35">
              <BellOff size={96} />
              <p className="mt-4 text-[24px] font-bold">조용해요</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
