import { Check, Clock, X } from "lucide-react";
import type { Dict, Lang } from "@/lib/i18n/dict";
import { formatDate } from "@/lib/format";

type Step = { key: string; label: string; at: Date | null; state: "done" | "current" | "todo" | "held" };

/**
 * Where an order is, as three steps: received, confirmed by the office, billed. An order waiting for
 * approval shows that in place of "confirmed", and a cancelled order says so instead of drawing steps.
 */
export function OrderTimeline({
  status,
  createdAt,
  confirmedAt,
  exportedAt,
  t,
  lang,
}: {
  status: string;
  createdAt: Date;
  confirmedAt: Date | null;
  exportedAt: Date | null;
  t: Dict["orders"]["status"];
  lang: Lang;
}) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-danger-soft px-4 py-3 text-danger">
        <X size={20} aria-hidden />
        <p className="font-semibold">{t.CANCELLED}</p>
      </div>
    );
  }

  const held = status === "ON_HOLD";
  const confirmed = status === "CONFIRMED" || status === "EXPORTED";
  const billed = status === "EXPORTED";
  const steps: Step[] = [
    { key: "received", label: t.PLACED, at: createdAt, state: "done" },
    held
      ? { key: "held", label: t.ON_HOLD, at: null, state: "held" }
      : { key: "confirmed", label: t.CONFIRMED, at: confirmed ? (confirmedAt ?? null) : null, state: confirmed ? "done" : "current" },
    { key: "billed", label: t.EXPORTED, at: billed ? (exportedAt ?? null) : null, state: billed ? "done" : "todo" },
  ];

  return (
    <ol className="grid grid-cols-3" aria-label="Order progress">
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex flex-col items-center text-center">
          {i > 0 && (
            <span
              aria-hidden
              className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${s.state === "done" || (s.state !== "todo" && steps[i - 1].state === "done") ? "bg-success" : "bg-line-strong"}`}
            />
          )}
          <span
            className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${
              s.state === "done"
                ? "border-success bg-success text-white"
                : s.state === "held"
                  ? "border-amber-500 bg-amber-100 text-amber-800"
                  : s.state === "current"
                    ? "border-accent bg-bg text-accent"
                    : "border-line-strong bg-bg text-subtle"
            }`}
          >
            {s.state === "done" ? <Check size={16} aria-hidden strokeWidth={3} /> : s.state === "held" ? <Clock size={15} aria-hidden /> : <span className="h-2 w-2 rounded-full bg-current" />}
          </span>
          <span className={`mt-1.5 text-xs font-semibold ${s.state === "todo" ? "text-subtle" : "text-ink"}`}>{s.label}</span>
          {s.at && <span className="text-[11px] text-muted">{formatDate(s.at, lang)}</span>}
        </li>
      ))}
    </ol>
  );
}
