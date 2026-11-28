import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";
import { OrderStatus } from "@/components/retailer/order-status";
import { OrderTimeline } from "@/components/retailer/order-timeline";
import { RepeatOrderButton } from "@/components/retailer/repeat-order-button";
import { buttonStyles } from "@/components/ui";
import { requireRetailer } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { fmt, plural } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";
import { formatDateTimeLong } from "@/lib/format";
import { formatPaise } from "@/lib/money";

export default async function OrderDetailPage(props: PageProps<"/orders/[id]">) {
  const { retailer } = await requireRetailer();
  const { lang, t } = await getDict();
  const { id } = await props.params;
  const { new: isNew } = await props.searchParams;

  // The retailerId filter is the access check: other shops' orders look like "not found".
  const order = await db.order.findFirst({
    where: { id, retailerId: retailer.id },
    include: { lines: { include: { sku: true }, orderBy: { sku: { name: "asc" } } } },
  });

  if (!order) {
    return (
      <div className="py-20 text-center">
        <p className="text-muted">{t.orders.notFound}</p>
        <Link href="/orders" className={`${buttonStyles({ variant: "secondary", size: "md", inline: true })} mt-4`}>
          {t.orders.all}
        </Link>
      </div>
    );
  }

  const held = order.status === "ON_HOLD";
  return (
    <div className="mx-auto max-w-2xl lg:max-w-none">
      <Link href="/orders" className="-ml-1 mb-1 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} aria-hidden />
        {t.orders.all}
      </Link>

      {/* Straight after placing an order: a clear, calm confirmation before the details. */}
      {isNew && (
        <section
          className={`mb-5 flex flex-col items-center rounded-2xl px-5 py-7 text-center ${held ? "bg-amber-50 text-amber-900" : "bg-success-soft text-success-strong"}`}
        >
          <span
            className={`flex h-14 w-14 animate-pop items-center justify-center rounded-full text-white ${held ? "bg-amber-500" : "bg-success"}`}
          >
            {held ? <Clock size={28} aria-hidden /> : <CheckCircle2 size={30} aria-hidden />}
          </span>
          <h2 className="mt-3 text-xl font-bold">{t.orders.placedTitle}</h2>
          <p className="mt-1 max-w-sm text-sm">{held ? t.orders.heldBody : t.orders.placedBody}</p>
          <p className="mt-3 text-sm font-semibold tabular-nums">
            {fmt(t.orders.number, { n: order.number })} · {formatPaise(order.totalPaise)}
          </p>
        </section>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{fmt(t.orders.number, { n: order.number })}</h1>
          <p className="text-[13px] text-muted">{formatDateTimeLong(order.createdAt, lang)}</p>
        </div>
        <OrderStatus status={order.status} t={t.orders.status} />
      </div>

      <div className="mt-5 rounded-2xl border border-line bg-bg px-4 py-5 shadow-xs">
        <OrderTimeline
          status={order.status}
          createdAt={order.createdAt}
          confirmedAt={order.confirmedAt}
          exportedAt={order.exportedAt}
          t={t.orders.status}
          lang={lang}
        />
      </div>

      {/* One column on a phone; the items beside the totals once there is room. */}
      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-bg shadow-xs">
          {order.lines.map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold leading-snug">{lang === "hi" && l.sku.nameHi ? l.sku.nameHi : l.sku.name}</p>
                <p className="mt-0.5 text-[13px] text-muted">
                  {fmt(plural(l.qtyCases, t.cart.casesOne, t.cart.cases), { n: l.qtyCases })}
                  {l.freeCases > 0 && <span className="font-semibold text-success"> · {fmt(t.orders.free, { n: l.freeCases })}</span>}
                </p>
                {l.discountPaise > 0 && <p className="text-[13px] font-medium text-success tabular-nums">−{formatPaise(l.discountPaise)}</p>}
              </div>
              <p className="shrink-0 font-semibold tabular-nums">{formatPaise(l.grossPaise - l.discountPaise + l.gstPaise)}</p>
            </li>
          ))}
        </ul>

        <aside className="mt-4 lg:sticky lg:top-20 lg:mt-0">
          <dl className="space-y-2 rounded-2xl border border-line bg-bg p-4 text-[15px] shadow-xs">
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.itemsTotal}</dt>
              <dd className="tabular-nums">{formatPaise(order.subtotalPaise)}</dd>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between font-medium text-accent">
                <dt>{t.cart.schemeSavings}</dt>
                <dd className="tabular-nums">−{formatPaise(order.discountPaise)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.gst}</dt>
              <dd className="tabular-nums">{formatPaise(order.gstPaise)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-semibold">{t.cart.total}</dt>
              <dd className="text-xl font-bold tabular-nums">{formatPaise(order.totalPaise)}</dd>
            </div>
          </dl>

          {order.note && (
            <p className="mt-3 rounded-xl bg-surface px-4 py-3 text-sm text-muted">
              {t.orders.note}: <span className="text-ink">{order.note}</span>
            </p>
          )}

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <Link href="/catalogue" className={buttonStyles({ size: "md" })}>
              {t.orders.back}
            </Link>
            <div className="flex justify-center rounded-lg border border-line-strong bg-bg">
              <RepeatOrderButton lines={order.lines.map((l) => ({ skuId: l.skuId, qtyCases: l.qtyCases }))} label={t.orders.repeat} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
