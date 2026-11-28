import { Inbox, Sparkles } from "lucide-react";
import Link from "next/link";
import { AutoRefresh } from "@/components/desk/auto-refresh";
import { DeskStatus } from "@/components/desk/desk-status";
import { Badge } from "@/components/kit/badge";
import { EmptyState } from "@/components/kit/empty-state";
import { PageHeader } from "@/components/kit/page-header";
import { requireDesk } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { formatPaise } from "@/lib/money";

const TABS = [
  { key: "attention", label: "Needs attention", statuses: ["ON_HOLD", "PLACED"] as const },
  { key: "ready", label: "Ready for Tally", statuses: ["CONFIRMED"] as const },
  { key: "done", label: "Done", statuses: ["EXPORTED", "CANCELLED"] as const },
];

/** One column layout shared by the header row and every order row, so they always line up. */
const ROW_GRID = "lg:grid lg:grid-cols-[7rem_minmax(0,1.4fr)_10rem_6rem_minmax(0,1.3fr)_9rem]";

const EMPTY: Record<string, { title: string; body: string }> = {
  attention: { title: "All caught up", body: "New orders from shops will appear here." },
  ready: { title: "Nothing to export", body: "Confirmed orders waiting for the Tally export will appear here." },
  done: { title: "No finished orders yet", body: "Exported and cancelled orders will appear here." },
};

export default async function DeskQueue(props: PageProps<"/desk">) {
  await requireDesk();
  const { tab: rawTab } = await props.searchParams;
  const tab = TABS.find((t) => t.key === rawTab) ?? TABS[0];

  const [counts, orders] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.findMany({
      where: { status: { in: [...tab.statuses] } },
      include: { retailer: { select: { shopName: true, city: true } }, _count: { select: { lines: true } } },
      // Newest first on every tab, so the order that just arrived is the first thing the desk sees.
      // Credit holds stay easy to find: they carry an amber reason, and the tab count includes them.
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);
  const now = new Date();
  const isNew = (d: Date) => now.getTime() - d.getTime() < 60 * 60_000;
  const countOf = (statuses: readonly string[]) =>
    counts.filter((c) => statuses.includes(c.status)).reduce((s, c) => s + c._count, 0);

  return (
    <div>
      <AutoRefresh />
      <PageHeader title="Orders" description="Check each order, release credit holds, then export the confirmed ones to Tally." />

      <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-1">
        <div role="tablist" className="inline-flex gap-1 rounded-xl bg-surface p-1">
          {TABS.map((t) => {
            const active = t.key === tab.key;
            const n = countOf(t.statuses);
            return (
              <Link
                key={t.key}
                href={t.key === "attention" ? "/desk" : `/desk?tab=${t.key}`}
                role="tab"
                aria-selected={active}
                className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                  active ? "bg-bg text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {t.label}
                <span className={`min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums ${active ? "bg-accent text-white" : "bg-line text-muted"}`}>
                  {n}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-line bg-bg">
          <EmptyState icon={Inbox} title={EMPTY[tab.key].title} body={EMPTY[tab.key].body} />
        </div>
      ) : (
        // Cards on a phone, two columns of cards on a tablet, one table on a laptop or monitor.
        <div className="mt-4 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-line lg:bg-bg lg:shadow-xs">
          {/* Column names only where there is room for columns. */}
          <div className={`eyebrow hidden border-b border-line bg-canvas px-5 py-3 lg:gap-4 ${ROW_GRID}`}>
            <span>Order</span>
            <span>Shop</span>
            <span>Placed</span>
            <span>Items</span>
            <span>Status</span>
            <span className="text-right">Total</span>
          </div>
          <ul className="grid gap-3 md:grid-cols-2 lg:block lg:divide-y lg:divide-line">
            {orders.map((o) => (
              <li key={o.id} className="overflow-hidden rounded-2xl border border-line bg-bg shadow-xs lg:rounded-none lg:border-0 lg:shadow-none">
                <Link
                  href={`/desk/orders/${o.id}`}
                  className={`flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-canvas sm:px-5 ${ROW_GRID} lg:items-center lg:gap-4`}
                >
                  <span className="font-semibold tabular-nums">{o.number}</span>
                  <span className="min-w-0 truncate text-sm">
                    <span className="font-medium">{o.retailer.shopName}</span>
                    <span className="text-muted"> · {o.retailer.city}</span>
                  </span>
                  <span className="text-sm text-muted">{formatDateTime(o.createdAt)}</span>
                  <span className="text-sm text-muted">
                    {o._count.lines} {o._count.lines === 1 ? "item" : "items"}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <DeskStatus status={o.status} />
                    {isNew(o.createdAt) && (
                      <Badge tone="success" dot={false}>
                        New
                      </Badge>
                    )}
                    {o.source === "AI_TEXT" && (
                      <Badge tone="info" dot={false}>
                        <Sparkles size={11} aria-hidden />
                        AI
                      </Badge>
                    )}
                    {o.status === "ON_HOLD" && o.holdReason && <span className="text-[13px] font-medium text-amber-800">{o.holdReason}</span>}
                  </span>
                  <span className="text-lg font-bold tabular-nums lg:text-right">{formatPaise(o.totalPaise)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
