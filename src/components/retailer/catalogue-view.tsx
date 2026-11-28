"use client";

import { SearchX, Search, Tag, X } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/kit/empty-state";
import { fmt, plural, type Dict } from "@/lib/i18n/dict";
import { useCart } from "./cart-provider";
import { ProductCard } from "./product-card";

const OFFERS = "__offers__";

export function CatalogueView({ t }: { t: Dict["catalogue"] }) {
  const { items, lang } = useCart();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);

  const brands = useMemo(() => [...new Set(items.map((i) => i.brand))], [items]);
  const hasOffers = useMemo(() => items.some((i) => i.schemes.length > 0), [items]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (filter === null || (filter === OFFERS ? i.schemes.length > 0 : i.brand === filter)) &&
        (!q || `${i.name} ${i.nameHi ?? ""} ${i.code} ${i.brand}`.toLowerCase().includes(q)),
    );
  }, [items, query, filter]);

  // The chosen filter is dark, the rest are quiet: green is kept for the things you act on.
  const chip = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors ${
      active ? "border-ink bg-ink text-white" : "border-line bg-bg text-ink-2 hover:border-line-strong"
    }`;

  return (
    <div>
      {/* Search and filters stay under the header while the products scroll past. */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 bg-canvas/95 px-4 pb-2.5 pt-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="relative">
          <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            lang={lang}
            className="min-h-12 w-full rounded-xl border border-line-strong bg-bg pl-10 pr-10 text-base placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.close}
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface"
            >
              <X size={16} aria-hidden />
            </button>
          )}
        </div>

        <div className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group">
          <button type="button" className={chip(filter === null)} onClick={() => setFilter(null)}>
            {t.all}
          </button>
          {hasOffers && (
            <button type="button" className={chip(filter === OFFERS)} onClick={() => setFilter(filter === OFFERS ? null : OFFERS)}>
              <Tag size={14} aria-hidden />
              {t.offers}
            </button>
          )}
          {brands.length > 1 &&
            brands.map((b) => (
              <button key={b} type="button" className={chip(filter === b)} onClick={() => setFilter(filter === b ? null : b)}>
                {b}
              </button>
            ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title={t.empty} />
      ) : (
        <>
          <p className="mb-3 mt-1 text-[13px] text-muted">{fmt(plural(visible.length, t.productOne, t.products), { n: visible.length })}</p>
          {/* Two products across on a phone, so each picture is large; more as the screen grows. */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((item, i) => (
              // The first row is what the shopkeeper sees, so those photos are fetched straight away.
              <ProductCard key={item.id} item={item} t={t} priority={i < 4} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
