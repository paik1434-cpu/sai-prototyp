export function ChoiceChips<T extends string>({ options, value, onChange, size = 22, theme = 'dark', label }: {
  options: { value: T; label: string; sub?: string }[];
  value: T | null; onChange: (v: T) => void; size?: number; theme?: 'dark' | 'light'; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {options.map((o) => {
        const on = o.value === value;
        const base = theme === 'dark'
          ? on ? 'bg-sage text-sage-dark border-sage' : 'bg-card text-white border-line'
          : on ? 'bg-sage-dark text-white border-sage-dark' : 'bg-white text-ink border-beige';
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`flex flex-1 flex-col items-center justify-center rounded-[16px] border-2 px-2 py-2 font-bold transition-colors duration-150 ${base}`}
            style={{ fontSize: size }}
          >
            {o.label}
            {o.sub && <span className="num font-medium opacity-70" style={{ fontSize: Math.max(14, size * 0.6) }}>{o.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}
