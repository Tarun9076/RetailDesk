import { ChevronRight, ClipboardList } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/kit/empty-state";
import { OrderStatus } from "@/components/retailer/order-status";
import { RepeatOrderButton } from "@/components/retailer/repeat-order-button";
import { buttonStyles } from "@/components/ui";
import { requireRetailer } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { fmt, plural } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";
import { formatDate } from "@/lib/format";
import { formatPaise } from "@/lib/money";

export default async function OrdersPage() {
  const { retailer } = await requireRetailer();
  const { lang, t } = await getDict();

  // Scoped to the signed-in retailer: another shop's orders are never queried.
  const orders = await db.order.findMany({
    where: { retailerId: retailer.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { lines: { select: { skuId: true, qtyCases: true } } },
  });

  return (
    <div className="mx-auto max-w-2xl md:max-w-none">
      <h1 className="text-2xl font-bold">{t.orders.title}</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={t.orders.empty}
          action={
            <Link href="/catalogue" className={buttonStyles({ size: "md", inline: true })}>
              {t.orders.back}
            </Link>
          }
        />
      ) : (
        // One card per order: a column on a phone, a grid on a tablet or laptop.
        <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-col rounded-2xl border border-line bg-bg shadow-xs">
              <Link href={`/orders/${o.id}`} className="block rounded-t-2xl p-4 pb-3 transition-colors hover:bg-canvas">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{fmt(t.orders.number, { n: o.number })}</p>
                    <p className="text-[13px] text-muted">
                      {formatDate(o.createdAt, lang)} · {fmt(plural(o.lines.length, t.orders.itemsOne, t.orders.items), { n: o.lines.length })}
                    </p>
                  </div>
                  <OrderStatus status={o.status} t={t.orders.status} />
                </div>
                <p className="mt-3 flex items-center justify-between text-xl font-bold tabular-nums">
                  {formatPaise(o.totalPaise)}
                  <ChevronRight size={18} aria-hidden className="text-subtle" />
                </p>
              </Link>
              <div className="mt-auto border-t border-line px-2 py-1">
                <RepeatOrderButton lines={o.lines} label={t.orders.repeat} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
