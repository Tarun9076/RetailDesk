"use client";

import { ArrowLeft, ShoppingBag, Tag, Trash2, TriangleAlert } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/kit/empty-state";
import { buttonStyles, ErrorNote, inputStyles } from "@/components/ui";
import { fmt, plural, type Dict } from "@/lib/i18n/dict";
import { nextBenefitText, schemeText } from "@/lib/i18n/scheme";
import { formatPaise } from "@/lib/money";
import { splitProductName } from "@/lib/product-look";
import { maxOrderableCases } from "@/lib/pricing/engine";
import { useCart } from "./cart-provider";
import { ProductImage } from "./product-image";
import { QtyStepper } from "./qty-stepper";

export function CartView({
  t,
  availableCreditPaise,
}: {
  t: Dict["cart"];
  availableCreditPaise: number;
}) {
  const router = useRouter();
  const { items, lang, qty, priced, setQty, clear, hydrated, captureId } = useCart();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A fresh key per distinct cart: a retry after a dropped connection reuses it
  // (so the order is never doubled), while an edited cart is a new order.
  const signature = JSON.stringify(qty);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on cart contents
  const idempotencyKey = useMemo(() => crypto.randomUUID(), [signature]);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Wait for the saved cart to load so a full cart never flashes as "empty".
  if (!hydrated) return <div className="min-h-64" aria-busy="true" />;

  if (priced.lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title={t.empty}
        action={
          <Link href="/catalogue" className={buttonStyles({ size: "md", inline: true })}>
            {t.browse}
          </Link>
        }
      />
    );
  }

  const overCredit = priced.totalPaise > availableCreditPaise;

  async function place() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          captureId: captureId ?? undefined,
          note: note.trim() || undefined,
          lines: priced.lines.map((l) => ({ skuId: l.skuId, qtyCases: l.qtyCases })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { orderId?: string };
      if (res.ok && data.orderId) {
        clear();
        router.push(`/orders/${data.orderId}?new=1`);
        return;
      }
      if (res.status === 409) {
        setError(t.stockChanged);
        router.refresh(); // pull the latest stock into the catalogue
      } else {
        setError(t.failed);
      }
    } catch {
      setError(t.network);
    }
    setBusy(false);
  }

  const blocked = priced.hasIssues || busy;
  const placeLabel = busy ? t.placing : t.place;

  return (
    <div className="mx-auto max-w-2xl lg:max-w-none">
      <Link href="/catalogue" className="-ml-1 mb-1 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} aria-hidden />
        {t.continue}
      </Link>
      <h1 className="text-2xl font-bold">{t.title}</h1>

      {/* One column on a phone; items beside a sticky summary once there is room. */}
      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
          {priced.lines.map((line) => {
            const item = byId.get(line.skuId)!;
            const name = lang === "hi" && item.nameHi ? item.nameHi : item.name;
            const { title } = splitProductName(name);
            const max = maxOrderableCases(item.stockCases, item.schemes);
            return (
              <m.li
                key={line.skuId}
                exit={{ opacity: 0, x: -32, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0 }}
                transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                className="flex gap-3.5 overflow-hidden rounded-2xl border border-line bg-bg p-3.5 shadow-xs sm:gap-4 sm:p-4">
                <div className="w-20 shrink-0 sm:w-24">
                  <ProductImage name={item.name} brand={item.brand} imageUrl={item.imageUrl} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug">{title}</p>
                      <p className="mt-0.5 text-[13px] text-muted tabular-nums">
                        {fmt(plural(line.qtyCases, t.casesOne, t.cases), { n: line.qtyCases })} × {formatPaise(item.casePricePaise)}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold tabular-nums">{formatPaise(line.grossPaise)}</p>
                  </div>

                  <div className="mt-2.5 flex items-center gap-1.5">
                    <div className="w-36">
                      <QtyStepper value={line.qtyCases} max={max} onChange={(v) => setQty(line.skuId, v)} label={title} compact />
                    </div>
                    <button
                      type="button"
                      onClick={() => setQty(line.skuId, 0)}
                      aria-label={`${t.remove}: ${title}`}
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 size={18} aria-hidden />
                    </button>
                  </div>

                  <div className="mt-2 space-y-1 text-[13px]">
                    {line.freeCases > 0 && line.appliedScheme && (
                      <p className="flex items-start gap-1.5 font-semibold text-success">
                        <Tag size={13} aria-hidden className="mt-0.5 shrink-0" />
                        <span>
                          {fmt(t.free, { n: line.freeCases })} · {schemeText(line.appliedScheme, lang)}
                        </span>
                      </p>
                    )}
                    {line.discountPaise > 0 && line.appliedScheme && (
                      <p className="flex items-start gap-1.5 font-semibold text-success tabular-nums">
                        <Tag size={13} aria-hidden className="mt-0.5 shrink-0" />
                        <span>
                          −{formatPaise(line.discountPaise)} · {schemeText(line.appliedScheme, lang)}
                        </span>
                      </p>
                    )}
                    {line.nextBenefit && <p className="text-muted">{nextBenefitText(line.nextBenefit, lang, line.freeCases > 0)}</p>}
                    {line.issue && (
                      <p role="alert" className="flex items-start gap-1.5 font-medium text-danger">
                        <TriangleAlert size={15} aria-hidden className="mt-0.5 shrink-0" />
                        {line.issue.code === "OUT_OF_STOCK" ? t.outOfStock : fmt(t.notEnough, { n: line.issue.maxOrderableCases })}
                      </p>
                    )}
                  </div>
                </div>
              </m.li>
            );
          })}
          </AnimatePresence>
        </ul>

        <aside className="mt-4 pb-24 lg:sticky lg:top-20 lg:mt-0 lg:pb-0">
          <div className="rounded-2xl border border-line bg-bg p-4 shadow-xs sm:p-5">
            <p className="eyebrow">{t.summary}</p>
            <dl className="mt-3 space-y-2.5 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-muted">{t.itemsTotal}</dt>
                <dd className="tabular-nums">{formatPaise(priced.subtotalPaise)}</dd>
              </div>
              {priced.discountPaise > 0 && (
                <div className="flex justify-between font-medium text-success">
                  <dt>{t.schemeSavings}</dt>
                  <dd className="tabular-nums">−{formatPaise(priced.discountPaise)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">{t.gst}</dt>
                <dd className="tabular-nums">{formatPaise(priced.gstPaise)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-3">
                <dt className="text-base font-semibold">{t.total}</dt>
                <dd className="text-2xl font-bold tabular-nums">{formatPaise(priced.totalPaise)}</dd>
              </div>
              <div className="flex justify-between text-[13px] text-muted">
                <dt>{t.credit}</dt>
                <dd className="tabular-nums">{formatPaise(availableCreditPaise)}</dd>
              </div>
            </dl>

            {overCredit && (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                <TriangleAlert size={17} aria-hidden className="mt-0.5 shrink-0" />
                {t.creditWarning}
              </p>
            )}

            {/* A note is rare, so it stays folded away until asked for. */}
            <details className="mt-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-accent">{t.note}</summary>
              <textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 200))}
                rows={2}
                lang={lang}
                aria-label={t.note}
                className={`${inputStyles} mt-1 py-3`}
              />
            </details>

            {error && (
              <div className="mt-3">
                <ErrorNote>{error}</ErrorNote>
              </div>
            )}

            {/* Beside the summary on a laptop. */}
            <button
              type="button"
              disabled={blocked}
              onClick={place}
              className="mt-4 hidden min-h-14 w-full items-center justify-between rounded-xl bg-accent px-5 text-base font-semibold text-white shadow-xs transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-accent/45 disabled:shadow-none lg:flex"
            >
              <span>{placeLabel}</span>
              <span className="text-lg font-bold tabular-nums">{formatPaise(priced.totalPaise)}</span>
            </button>
          </div>
        </aside>
      </div>

      {/* On a phone the button waits at the bottom of the screen, under the thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <button
          type="button"
          disabled={blocked}
          onClick={place}
          className="mx-auto flex min-h-14 w-full max-w-2xl items-center justify-between rounded-xl bg-accent px-5 text-base font-semibold text-white shadow-md transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-accent/45 disabled:shadow-none"
        >
          <span>{placeLabel}</span>
          <span className="text-lg font-bold tabular-nums">{formatPaise(priced.totalPaise)}</span>
        </button>
      </div>
    </div>
  );
}
