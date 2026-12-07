import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { useRef, type ReactNode } from 'react';

export type DockItem = { id: string; label: string; icon: ReactNode; active?: boolean; onClick: () => void };

function Icon({ item, mouseX, base, max }: { item: DockItem; mouseX: MotionValue<number>; base: number; max: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  const dist = useTransform(mouseX, (v) => { const b = ref.current?.getBoundingClientRect(); return b ? v - b.x - b.width / 2 : 999; });
  const size = useSpring(useTransform(dist, [-220, 0, 220], [base, max, base]), { mass: 0.1, stiffness: 160, damping: 14 });
  return (
    <motion.button ref={ref} data-guide={`dock-${item.id}`} data-sfx={item.id === 'home' ? 'back' : 'open'} whileTap={{ scale: 0.86 }} style={{ width: size, height: size }} onClick={item.onClick} aria-label={item.label}
      className={`relative flex flex-col items-center justify-center rounded-[26px] border ${item.active ? 'border-white/60 bg-white/25' : 'border-white/15 bg-white/10'} text-white`}>
      {item.icon}
      <span className="absolute -bottom-9 whitespace-nowrap text-[20px] font-bold text-white/90">{item.label}</span>
    </motion.button>
  );
}

/** 21st.dev 'Mac-Style Floating Dock' 패턴을 참고한 확대 독 (커서가 가까워지면 아이콘이 커져요) */
export function GlassDock({ items, base = 92, max = 128 }: { items: DockItem[]; base?: number; max?: number }) {
  const mouseX = useMotionValue(Infinity);
  return (
    <motion.div onMouseMove={(e) => mouseX.set(e.clientX)} onMouseLeave={() => mouseX.set(Infinity)}
      className="glass-ink flex items-end gap-5 rounded-[40px] border border-white/15 px-6 py-5">
      {items.map((it) => <Icon key={it.id} item={it} mouseX={mouseX} base={base} max={max} />)}
    </motion.div>
  );
}
