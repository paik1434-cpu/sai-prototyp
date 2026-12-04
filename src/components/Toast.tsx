import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';

export function useToast(ms = 2600) {
  const [msg, setMsg] = useState<string | null>(null);
  const t = useRef<number | undefined>(undefined);
  const show = useCallback((m: string) => {
    setMsg(m);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setMsg(null), ms);
  }, [ms]);
  return { msg, show };
}

export function Toast({ msg, size = 30, theme = 'dark' }: { msg: string | null; size?: number; theme?: 'dark' | 'light' }) {
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-6 z-50 flex justify-center">
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className={`flex items-center gap-3 rounded-full border px-7 py-3 font-bold ${theme === 'dark' ? 'border-sage glass bg-sage/15 text-sage' : 'border-sage-dark bg-sage-dark text-white'}`}
            style={{ fontSize: size }}
          >
            <CheckCircle2 size={size} /> {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
