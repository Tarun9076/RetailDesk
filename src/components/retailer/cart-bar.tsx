"use client";

import { ChevronRight, ShoppingBag } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { spring } from "@/components/kit/motion";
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
  const show = count > 0 && pathname === "/catalogue";

  return (
    <AnimatePresence>
      {show && (
    <m.div
      key="cart-bar"
      initial={{ y: 28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 28, opacity: 0 }}
      transition={spring}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 px-3 pb-2.5 sm:px-6 md:bottom-0 md:pb-5"
    >
      <Link
        href="/cart"
        className="pointer-events-auto mx-auto flex min-h-14 max-w-xl items-center justify-between gap-3 rounded-2xl bg-accent pl-4 pr-3.5 text-white shadow-lg transition-colors hover:bg-accent-strong active:bg-accent-strong"
      >
        <span className="flex min-w-0 items-center gap-3">
          <ShoppingBag size={22} aria-hidden />
          <span className="min-w-0 truncate text-[15px] font-semibold">
            {fmt(plural(count, t.itemsOne, t.items), { n: count })}
            <span className="hidden min-[400px]:inline font-medium text-white/80"> · {t.viewCart}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-lg font-bold tabular-nums">
          <m.span key={priced.totalPaise} initial={{ y: 6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={spring}>
            {formatPaise(priced.totalPaise)}
          </m.span>
          <ChevronRight size={20} aria-hidden className="opacity-80" />
        </span>
      </Link>
    </m.div>
      )}
    </AnimatePresence>
  );
}
