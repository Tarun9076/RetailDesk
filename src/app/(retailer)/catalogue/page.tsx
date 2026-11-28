import { CatalogueView } from "@/components/retailer/catalogue-view";
import { requireRetailer } from "@/lib/auth/dal";
import { fmt } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";
import { getCreditPosition } from "@/lib/orders/exposure";
import { formatPaise, formatPriceShort } from "@/lib/money";

export default async function CataloguePage() {
  const { retailer } = await requireRetailer();
  const [{ t }, credit] = await Promise.all([getDict(), getCreditPosition(retailer.id)]);
  const over = credit.availablePaise < 0;
  const used = credit.limitPaise > 0 ? Math.min(100, Math.max(0, Math.round((credit.usedPaise / credit.limitPaise) * 100))) : 100;
  return (
    <>
      {/* The one thing a shopkeeper needs before ordering: what they can still take on credit, and how much of the limit is used. */}
      <section aria-label={t.catalogue.credit} className="mb-1 rounded-2xl border border-line bg-bg px-4 py-3 shadow-xs">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[13px] font-medium text-muted">{t.catalogue.credit}</span>
          <span className={`text-lg font-bold tabular-nums ${over ? "text-danger" : "text-ink"}`}>{formatPaise(credit.availablePaise)}</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={used}
          aria-label={fmt(t.catalogue.creditOf, { used: formatPriceShort(credit.usedPaise), limit: formatPriceShort(credit.limitPaise) })}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-500 ${over || used >= 90 ? "bg-danger" : used >= 70 ? "bg-amber-500" : "bg-accent"}`}
            style={{ width: `${used}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-muted tabular-nums">
          {fmt(t.catalogue.creditOf, { used: formatPriceShort(credit.usedPaise), limit: formatPriceShort(credit.limitPaise) })}
        </p>
      </section>
      <CatalogueView t={t.catalogue} />
    </>
  );
}
