"use client";

import { Check, Plus, Tag } from "lucide-react";
import { m } from "motion/react";
import { useState } from "react";
import { LOW_STOCK_CASES, type CatalogueItem } from "@/lib/catalogue-types";
import { fmt, plural, type Dict } from "@/lib/i18n/dict";
import { nextBenefitText, schemeShort } from "@/lib/i18n/scheme";
import { formatBp, formatPaise, formatPriceShort } from "@/lib/money";
import { packSizeFrom, splitProductName } from "@/lib/product-look";
import { maxOrderableCases } from "@/lib/pricing/engine";
import { useCart } from "./cart-provider";
import { ProductImage } from "./product-image";
import { ProductSheet } from "./product-sheet";
import { QtyStepper } from "./qty-stepper";

/**
 * One product. The picture is large, the offer sits on it as a badge, and the way to add it is a
 * small control on the picture itself, so a shopkeeper can fill a cart without leaving the grid.
 * Under the picture the price is the loudest thing; tap the picture or the name for the full details.
 */
export function ProductCard({ item, t, priority = false }: { item: CatalogueItem; t: Dict["catalogue"]; priority?: boolean }) {
  const { lang, qty, setQty, lineFor } = useCart();
  const [open, setOpen] = useState(false);
  const n = qty[item.id] ?? 0;
  const line = lineFor(item.id);
  const out = item.stockCases === 0;
  const low = !out && item.stockCases <= LOW_STOCK_CASES;
  const max = maxOrderableCases(item.stockCases, item.schemes);
  const name = lang === "hi" && item.nameHi ? item.nameHi : item.name;
  const { title } = splitProductName(name);
  const size = packSizeFrom(item.name);
  const offer = item.schemes[0];

  return (
    <article aria-label={title} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-bg shadow-xs">
      <div className="relative">
        <button type="button" onClick={() => setOpen(true)} className="block w-full text-left" aria-label={`${title}: ${t.details}`}>
          <ProductImage name={item.name} brand={item.brand} imageUrl={item.imageUrl} dim={out} priority={priority} flat />
        </button>

        {out ? (
          <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-ink/85 px-2 py-1 text-[11px] font-bold leading-none text-white">
            {t.outOfStock}
          </span>
        ) : (
          offer && (
            <span className="pointer-events-none absolute left-2 top-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-md bg-success px-2 py-1.5 text-[11px] font-bold leading-none text-white shadow-sm">
              <Tag size={11} aria-hidden className="shrink-0" />
              <span className="truncate">{schemeShort(offer, lang)}</span>
              {item.schemes.length > 1 && <span className="shrink-0 opacity-80">+{item.schemes.length - 1}</span>}
            </span>
          )
        )}
        {size && n === 0 && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-bg/90 px-1.5 py-1 text-[11px] font-semibold leading-none text-ink-2 shadow-xs">
            {size}
          </span>
        )}

        {/* Add, or the quantity once it is in the cart. 44 px tall so a thumb finds it. */}
        {!out &&
          (n === 0 ? (
            <m.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setQty(item.id, 1)}
              className="absolute bottom-2 right-2 flex h-11 items-center gap-1 rounded-lg border border-accent bg-bg pl-3 pr-3.5 text-sm font-bold text-accent shadow-md"
            >
              <Plus size={16} aria-hidden strokeWidth={2.6} />
              {t.add}
            </m.button>
          ) : (
            <div className="absolute bottom-2 right-2 animate-pop">
              <QtyStepper value={n} max={max} onChange={(v) => setQty(item.id, v)} label={title} solid />
            </div>
          ))}
      </div>

      <div className="flex flex-1 flex-col p-3 pt-2.5">
        <button type="button" onClick={() => setOpen(true)} className="text-left">
          {/* The price comes first, straight under the picture, so prices line up across a row and can be compared at a glance. */}
          <p className="flex flex-wrap items-baseline gap-x-1">
            <span className="text-xl font-bold tracking-tight tabular-nums">{formatPriceShort(item.casePricePaise)}</span>
            <span className="text-xs text-muted">{t.perCase}</span>
          </p>
          <h2 className="mt-0.5 line-clamp-2 text-[14px] font-medium leading-[1.3] text-ink">{title}</h2>
          {/* GST is always stated, never implied: "+18% GST extra", or "No GST". */}
          <p className="mt-1 text-xs leading-4 text-muted">{item.gstRateBp > 0 ? fmt(t.gstExtra, { rate: formatBp(item.gstRateBp) }) : t.noGst}</p>
          <p className="text-xs leading-4 text-muted tabular-nums">{fmt(t.perPiece, { price: formatPaise(item.unitPricePaise), n: item.piecesPerCase })}</p>
        </button>

        {low && (
          <p className="mt-1.5 text-xs font-semibold text-amber-800">
            {fmt(plural(item.stockCases, t.lowStockOne, t.lowStock), { n: item.stockCases })}
          </p>
        )}

        {n > 0 && (
          <div className="mt-2 space-y-0.5 text-xs leading-4">
            {line && (line.freeCases > 0 || line.discountPaise > 0) && (
              <p className="flex items-center gap-1 font-semibold text-success">
                <Check size={13} aria-hidden strokeWidth={2.6} />
                {line.freeCases > 0 && `${fmt(t.freeCases, { n: line.freeCases })} ${line.freeCases === 1 ? t.caseOne : t.cases}`}
                {line.discountPaise > 0 && `−${formatPaise(line.discountPaise)}`}
              </p>
            )}
            {n >= max ? (
              <p className="font-medium text-amber-800">{fmt(t.maxAvailable, { n: max })}</p>
            ) : (
              line?.nextBenefit && <p className="text-muted">{nextBenefitText(line.nextBenefit, lang, (line.freeCases ?? 0) > 0)}</p>
            )}
          </div>
        )}
      </div>

      {open && <ProductSheet item={item} t={t} onClose={() => setOpen(false)} />}
    </article>
  );
}
