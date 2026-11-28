import { Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { ChangeProduct } from "@/components/desk/change-product";
import { DeskActions } from "@/components/desk/desk-actions";
import { DeskStatus } from "@/components/desk/desk-status";
import { Badge } from "@/components/kit/badge";
import { PageHeader } from "@/components/kit/page-header";
import { requireDesk } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { formatDateTimeLong } from "@/lib/format";
import { formatPaise } from "@/lib/money";
import { getCreditPosition } from "@/lib/orders/exposure";

const EVENT_LABEL: Record<string, string> = {
  REVISE: "Product changed",
  CONFIRM: "Confirmed",
  RELEASE: "Credit hold released",
  CANCEL: "Cancelled",
  EXPORT: "Exported to Tally",
};

const panel = "rounded-2xl border border-line bg-bg shadow-xs";

export default async function DeskOrderPage(props: PageProps<"/desk/orders/[id]">) {
  await requireDesk();
  const { id } = await props.params;
  const { revised } = await props.searchParams;

  const order = await db.order.findUnique({
    where: { id },
    include: {
      retailer: { include: { salesman: { select: { name: true } } } },
      placedBy: { select: { name: true } },
      lines: { include: { sku: true }, orderBy: { sku: { name: "asc" } } },
      events: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  const [credit, skuOptions] = await Promise.all([
    getCreditPosition(order.retailerId),
    order.status === "PLACED" || order.status === "ON_HOLD"
      ? db.sku.findMany({
          where: { active: true },
          select: { id: true, name: true, stockCases: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);
  const editable = order.status === "PLACED" || order.status === "ON_HOLD";
  // A held order is not counted in "used", so compare it against what is left.
  const overBy = order.status === "ON_HOLD" ? order.totalPaise - credit.availablePaise : 0;

  return (
    <div>
      <PageHeader
        back={{ href: "/desk", label: "All orders" }}
        title={<span className="tabular-nums">{order.number}</span>}
        meta={
          <>
            <DeskStatus status={order.status} />
            {order.source === "AI_TEXT" && (
              <Badge tone="info" dot={false}>
                <Sparkles size={11} aria-hidden />
                AI captured
              </Badge>
            )}
          </>
        }
        description={
          <>
            {order.placedBy ? (
              <>
                Taken by salesman <span className="font-medium text-ink">{order.placedBy.name}</span> for the shop.{" "}
              </>
            ) : null}
            Received {formatDateTimeLong(order.createdAt)}
            {order.capturedAt && Math.abs(order.createdAt.getTime() - order.capturedAt.getTime()) > 10 * 60_000
              ? `, taken offline at ${formatDateTimeLong(order.capturedAt)}`
              : ""}
            {order.retailer.salesman && !order.placedBy ? <>. Shop&apos;s salesman: {order.retailer.salesman.name}</> : null}
          </>
        }
      />

      {revised && (
        <p className="mb-4 rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium text-accent-strong">
          Product changed and the order was priced again.
          {revised === "learned" &&
            ` Remembered: the next time ${order.retailer.shopName} writes those words, this product is suggested.`}
        </p>
      )}

      <div className="mb-5">
        <DeskActions orderId={order.id} status={order.status} overByLabel={overBy > 0 ? formatPaise(overBy) : null} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="space-y-5">
          {order.rawMessage && (
            <section className={`${panel} p-4 sm:p-5`}>
              <h2 className="eyebrow">Original message</h2>
              <p className="mt-2 whitespace-pre-wrap rounded-lg bg-canvas px-3.5 py-3 text-[15px] leading-relaxed">{order.rawMessage}</p>
            </section>
          )}

          <section aria-label="Items" className={`${panel} overflow-hidden`}>
            <ul className="divide-y divide-line">
              {order.lines.map((l) => (
                <li key={l.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug">{l.sku.name}</p>
                      <p className="text-xs text-muted">{l.sku.code}</p>
                      <p className="mt-1.5 text-sm tabular-nums">
                        {l.qtyCases} {l.qtyCases === 1 ? "case" : "cases"}
                        {l.freeCases > 0 && <span className="font-semibold text-success"> + {l.freeCases} free</span>}
                        <span className="text-muted"> × {formatPaise(l.unitPricePaise * l.sku.piecesPerCase)}</span>
                      </p>
                      {l.discountPaise > 0 && (
                        <p className="text-sm font-medium text-success tabular-nums">
                          {l.schemeLabel ?? "Scheme"}: −{formatPaise(l.discountPaise)}
                        </p>
                      )}
                      {l.originalText && (
                        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                          <span>Wrote: “{l.originalText}”</span>
                          {l.confidence !== null && (
                            <Badge tone={l.confidence >= 0.8 ? "success" : l.confidence >= 0.5 ? "warning" : "danger"}>
                              {l.confidence >= 0.8 ? "AI sure" : l.confidence >= 0.5 ? "Check this line" : "AI not sure"}
                            </Badge>
                          )}
                        </p>
                      )}
                      {editable && (
                        <ChangeProduct
                          orderId={order.id}
                          lineId={l.id}
                          currentSkuId={l.skuId}
                          options={skuOptions}
                          shop={order.retailer.shopName}
                          remembers={!!l.originalText}
                        />
                      )}
                    </div>
                    <p className="shrink-0 font-bold tabular-nums">{formatPaise(l.grossPaise - l.discountPaise + l.gstPaise)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line bg-canvas p-4 text-[15px] sm:p-5">
              <div className="flex justify-between">
                <dt className="text-muted">Items (excl. GST)</dt>
                <dd className="tabular-nums">{formatPaise(order.subtotalPaise)}</dd>
              </div>
              {order.discountPaise > 0 && (
                <div className="flex justify-between font-medium text-success">
                  <dt>Scheme discount</dt>
                  <dd className="tabular-nums">−{formatPaise(order.discountPaise)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">GST</dt>
                <dd className="tabular-nums">{formatPaise(order.gstPaise)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-3">
                <dt className="font-semibold">Total (incl. GST)</dt>
                <dd className="text-xl font-bold tabular-nums">{formatPaise(order.totalPaise)}</dd>
              </div>
            </dl>
          </section>

          {order.note && (
            <section className={`${panel} p-4 sm:p-5`}>
              <h2 className="eyebrow">Note from the shop</h2>
              <p className="mt-2 whitespace-pre-wrap">{order.note}</p>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <section className={`${panel} p-4 sm:p-5`}>
            <h2 className="eyebrow">Shop</h2>
            <p className="mt-1.5 text-lg font-semibold leading-tight">{order.retailer.shopName}</p>
            <p className="text-sm text-muted">
              {order.retailer.name} · {order.retailer.city}
            </p>
            <p className="text-sm text-muted tabular-nums">{order.retailer.phone}</p>

            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Credit limit</dt>
                <dd className="tabular-nums">{formatPaise(credit.limitPaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Account balance</dt>
                <dd className="tabular-nums">{formatPaise(credit.outstandingPaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Open orders</dt>
                <dd className="tabular-nums">{formatPaise(credit.openOrdersPaise)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2.5 font-semibold">
                <dt>Available</dt>
                <dd className={`tabular-nums ${credit.availablePaise < 0 ? "text-danger" : ""}`}>{formatPaise(credit.availablePaise)}</dd>
              </div>
            </dl>

            {order.status === "ON_HOLD" && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">{order.holdReason ?? "Over credit limit"}</p>
            )}
          </section>

          <section className={`${panel} p-4 sm:p-5`}>
            <h2 className="eyebrow">History</h2>
            <ol className="mt-3 space-y-0 text-sm">
              {[
                { key: "placed", title: "Order placed", detail: formatDateTimeLong(order.createdAt), note: null as string | null },
                ...order.events.map((e) => ({
                  key: e.id,
                  title: EVENT_LABEL[e.action] ?? e.action,
                  detail: `${e.byName} · ${formatDateTimeLong(e.createdAt)}`,
                  note: e.note && e.action !== "EXPORT" ? e.note : null,
                })),
              ].map((e, i, all) => (
                <li key={e.key} className="relative pb-4 pl-6 last:pb-0">
                  {i < all.length - 1 && <span aria-hidden className="absolute left-[5px] top-3.5 h-full w-px bg-line-strong" />}
                  <span aria-hidden className="absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 border-accent bg-bg" />
                  <p className="font-semibold">{e.title}</p>
                  <p className="text-muted">{e.detail}</p>
                  {e.note && <p className="mt-0.5">“{e.note}”</p>}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
