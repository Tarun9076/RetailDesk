"use client";

import { Tag } from "lucide-react";
import { Sheet } from "@/components/kit/sheet";
import { Button } from "@/components/ui";
import { LOW_STOCK_CASES, type CatalogueItem } from "@/lib/catalogue-types";
import { fmt, plural, type Dict } from "@/lib/i18n/dict";
import { nextBenefitText, schemeText } from "@/lib/i18n/scheme";
import { formatBp, formatPaise } from "@/lib/money";
import { splitProductName } from "@/lib/product-look";
import { maxOrderableCases } from "@/lib/pricing/engine";
import { useCart } from "./cart-provider";
import { ProductImage } from "./product-image";
import { QtyStepper } from "./qty-stepper";

/**
 * Everything about one product in one place: a larger picture, the price and GST spelled out, each offer
 * in full, how much is in stock, and the quantity. Opened by tapping a product card.
 */
export function ProductSheet({ item, t, onClose }: { item: CatalogueItem; t: Dict["catalogue"]; onClose: () => void }) {
  const { lang, qty, setQty, lineFor } = useCart();
  const n = qty[item.id] ?? 0;
  const line = lineFor(item.id);
  const out = item.stockCases === 0;
  const low = !out && item.stockCases <= LOW_STOCK_CASES;
  const max = maxOrderableCases(item.stockCases, item.schemes);
  const name = lang === "hi" && item.nameHi ? item.nameHi : item.name;
  const { title, detail } = splitProductName(name);

  const row = "flex items-baseline justify-between gap-4 py-2.5";

  return (
    <Sheet
      open
      onClose={onClose}
      title={t.details}
      closeLabel={t.close}
      footer={
        out ? null : n === 0 ? (
          <Button type="button" onClick={() => setQty(item.id, 1)}>
            {t.addToCart}
          </Button>
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-40 shrink-0">
              <QtyStepper value={n} max={max} onChange={(v) => setQty(item.id, v)} label={title} />
            </div>
            <Button type="button" inline className="flex-1" onClick={onClose}>
              {t.done}
            </Button>
          </div>
        )
      }
    >
      <div className="flex gap-4">
        <div className="w-28 shrink-0 sm:w-32">
          <ProductImage name={item.name} brand={item.brand} imageUrl={item.imageUrl} dim={out} priority />
        </div>
        <div className="min-w-0">
          <p className="eyebrow">{item.brand}</p>
          <p className="mt-0.5 text-lg font-semibold leading-snug">{title}</p>
          {detail && <p className="text-sm text-muted">{detail}</p>}
          <p className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight tabular-nums">{formatPaise(item.casePricePaise)}</span>
            <span className="text-sm text-muted">{t.perCase}</span>
          </p>
        </div>
      </div>

      {item.schemes.length > 0 && (
        <div className="mt-4 rounded-xl bg-success-soft p-3.5">
          <p className="eyebrow text-success-strong">{t.schemesTitle}</p>
          <ul className="mt-2 space-y-1.5">
            {item.schemes.map((s) => (
              <li key={schemeText(s, "en")} className="flex items-start gap-2 text-[15px] font-semibold text-success-strong">
                <Tag size={15} aria-hidden className="mt-1 shrink-0" />
                {schemeText(s, lang)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="mt-3 divide-y divide-line text-[15px]">
        <div className={row}>
          <dt className="text-muted">GST</dt>
          <dd className="font-medium">{item.gstRateBp > 0 ? fmt(t.gstExtra, { rate: formatBp(item.gstRateBp) }) : t.noGst}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted">{t.exclGst}</dt>
          <dd className="font-medium tabular-nums">{fmt(t.perPiece, { price: formatPaise(item.unitPricePaise), n: item.piecesPerCase })}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted">{t.inStock}</dt>
          <dd className={`font-medium ${out ? "text-danger" : low ? "text-amber-800" : ""}`}>
            {out ? t.outOfStock : low ? fmt(plural(item.stockCases, t.lowStockOne, t.lowStock), { n: item.stockCases }) : fmt(t.inStockCases, { n: item.stockCases })}
          </dd>
        </div>
      </dl>

      {n > 0 && line && (
        <div className="mt-3 rounded-xl bg-surface p-3.5 text-sm">
          <p className="flex items-baseline justify-between gap-3 font-semibold tabular-nums">
            <span>
              {n} {n === 1 ? t.caseOne : t.cases}
              {line.freeCases > 0 && <span className="text-success"> · {fmt(t.freeCases, { n: line.freeCases })}</span>}
            </span>
            <span>
              {formatPaise(line.taxablePaise)} <span className="text-xs font-normal text-muted">{t.exclGst}</span>
            </span>
          </p>
          {line.discountPaise > 0 && <p className="mt-1 font-medium text-success tabular-nums">−{formatPaise(line.discountPaise)}</p>}
          {n >= max ? (
            <p className="mt-1 text-amber-800">{fmt(t.maxAvailable, { n: max })}</p>
          ) : (
            line.nextBenefit && <p className="mt-1 text-muted">{nextBenefitText(line.nextBenefit, lang, line.freeCases > 0)}</p>
          )}
        </div>
      )}
    </Sheet>
  );
}
