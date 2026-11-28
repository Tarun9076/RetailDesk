"use client";

import { Minus, Plus } from "lucide-react";

/**
 * Large, thumb-friendly stepper: minus, the number, plus. Typing a number also works.
 * `compact` is for narrow cards (it once collapsed to 4 px on a 320 px phone): the number box cannot
 * shrink below a readable width. `solid` is the green version that sits on top of a product picture.
 */
export function QtyStepper({
  value,
  max,
  onChange,
  label,
  compact = false,
  solid = false,
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
  compact?: boolean;
  solid?: boolean;
}) {
  const size = solid ? "h-11" : "h-12";
  const tone = solid ? "text-white hover:bg-white/15 active:bg-white/20" : "text-accent hover:bg-accent/10 active:bg-accent/15";
  const btn = `flex ${size} ${compact || solid ? "w-11" : "w-12"} shrink-0 items-center justify-center rounded-lg transition-colors ${tone} disabled:cursor-not-allowed disabled:opacity-35`;
  return (
    <div
      className={`flex items-center rounded-lg ${solid ? "bg-accent shadow-md" : "bg-accent-soft"}`}
      role="group"
      aria-label={label}
    >
      <button type="button" className={btn} aria-label={`${label} −`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        <Minus size={18} aria-hidden strokeWidth={2.4} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")) || 0)}
        onFocus={(e) => e.target.select()}
        className={`${size} ${solid ? "w-9 flex-none text-white" : "min-w-[2.5rem] flex-1 text-ink"} bg-transparent text-center text-base font-bold tabular-nums focus:shadow-none focus:outline-none`}
      />
      <button type="button" className={btn} aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={18} aria-hidden strokeWidth={2.4} />
      </button>
    </div>
  );
}
