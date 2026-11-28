import type { ReactNode } from "react";

export type Tone = "neutral" | "success" | "warning" | "danger" | "info";

const TONE: Record<Tone, { box: string; dot: string }> = {
  neutral: { box: "bg-surface text-ink-2", dot: "bg-subtle" },
  success: { box: "bg-success-soft text-success-strong", dot: "bg-success" },
  warning: { box: "bg-amber-100 text-amber-900", dot: "bg-amber-500" },
  danger: { box: "bg-danger-soft text-danger", dot: "bg-danger" },
  info: { box: "bg-info-soft text-info", dot: "bg-info" },
};

/** A small status label. The dot repeats the colour as a shape, and the words always say what it means. */
export function Badge({ tone = "neutral", dot = true, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  const t = TONE[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${t.box}`}>
      {dot && <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />}
      {children}
    </span>
  );
}
