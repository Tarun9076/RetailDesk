"use client";

import { ChevronRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { fmt, plural, type Dict } from "@/lib/i18n/dict";
import { formatPaise } from "@/lib/money";
import { useCart } from "./cart-provider";

/**
 * The cart, always one thumb-tap away while browsing: how many things, and the total. It floats
 * above the tab bar as a single bar, so the catalogue behind it stays visible and calm.
 */
export function CartBar({ t }: { t: Dict["catalogue"] }) {
  const { count, priced } = useCart();
  const pathname = usePathname();
  if (count === 0 || pathname !== "/catalogue") return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 px-3 pb-2.5 sm:px-6 md:bottom-0 md:pb-5">
      <Link
        href="/cart"
        className="pointer-events-auto mx-auto flex min-h-14 max-w-xl animate-rise items-center justify-between gap-3 rounded-2xl bg-accent pl-4 pr-3.5 text-white shadow-lg transition-colors hover:bg-accent-strong active:bg-accent-strong"
      >
        <span className="flex min-w-0 items-center gap-3">
          <ShoppingBag size={22} aria-hidden />
          <span className="min-w-0 truncate text-[15px] font-semibold">
            {fmt(plural(count, t.itemsOne, t.items), { n: count })}
            <span className="hidden min-[400px]:inline font-medium text-white/80"> · {t.viewCart}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-lg font-bold tabular-nums">
          {formatPaise(priced.totalPaise)}
          <ChevronRight size={20} aria-hidden className="opacity-80" />
        </span>
      </Link>
    </div>
  );
}
