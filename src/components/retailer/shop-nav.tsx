"use client";

import { ClipboardList, LayoutGrid, MessageSquareText, ShoppingBag, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dict } from "@/lib/i18n/dict";
import { useCart } from "./cart-provider";

interface Tab {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  active: boolean;
  badge?: number;
}

function useTabs(t: Dict["nav"]): Tab[] {
  const pathname = usePathname();
  const { count } = useCart();
  const on = (p: string) => pathname === p || pathname.startsWith(p + "/");
  return [
    { href: "/catalogue", label: t.catalogue, short: t.catalogue, icon: LayoutGrid, active: on("/catalogue") },
    { href: "/capture", label: t.capture, short: t.captureShort, icon: MessageSquareText, active: on("/capture") },
    { href: "/orders", label: t.orders, short: t.orders, icon: ClipboardList, active: on("/orders") },
    { href: "/cart", label: t.cart, short: t.cart, icon: ShoppingBag, active: on("/cart"), badge: count },
  ];
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold leading-none text-white ring-2 ring-bg">
      {n > 99 ? "99+" : n}
    </span>
  );
}

/** The tabs inside the header on a tablet or laptop. */
export function TopNav({ t }: { t: Dict["nav"] }) {
  const tabs = useTabs(t);
  return (
    <nav aria-label="Main" className="ml-2 hidden flex-1 items-stretch gap-1 md:flex">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={`relative flex items-center gap-2 px-3 text-sm font-semibold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full ${
            tab.active ? "text-ink after:bg-accent" : "text-muted after:bg-transparent hover:text-ink"
          }`}
        >
          <span className="relative">
            <tab.icon size={18} aria-hidden strokeWidth={tab.active ? 2.2 : 1.8} />
            <Badge n={tab.badge ?? 0} />
          </span>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The tabs along the bottom of a phone, where the thumb is. They step aside on the cart screen, which
 * has its own bar for placing the order.
 */
export function BottomNav({ t }: { t: Dict["nav"] }) {
  const tabs = useTabs(t);
  const pathname = usePathname();
  if (pathname === "/cart") return null;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold leading-tight transition-colors ${
              tab.active ? "text-accent" : "text-muted"
            }`}
          >
            <span className={`relative flex h-7 w-14 items-center justify-center rounded-full transition-colors ${tab.active ? "bg-accent-soft" : ""}`}>
              <tab.icon size={21} aria-hidden strokeWidth={tab.active ? 2.2 : 1.8} />
              <span className="absolute right-3 top-0">
                <Badge n={tab.badge ?? 0} />
              </span>
            </span>
            <span className="max-w-full truncate">{tab.short}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
