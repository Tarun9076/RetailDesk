"use client";

import {
  ClipboardList,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Store,
  Truck,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DownloadAppButton } from "@/components/install/download-app-button";
import { Logo } from "@/components/kit/logo";
import type { Dict } from "@/lib/i18n/dict";

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (p: string) => boolean;
  badge?: "attention";
}

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Daily work",
    items: [
      { href: "/desk/dashboard", label: "Dashboard", icon: LayoutDashboard, match: (p) => p.startsWith("/desk/dashboard") },
      { href: "/desk", label: "Orders", icon: ClipboardList, match: (p) => p === "/desk" || p.startsWith("/desk/orders"), badge: "attention" },
      { href: "/desk/export", label: "Export", icon: FileSpreadsheet, match: (p) => p.startsWith("/desk/export") },
      { href: "/desk/loading", label: "Loading list", icon: Truck, match: (p) => p.startsWith("/desk/loading") },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/desk/shops", label: "Shops", icon: Store, match: (p) => p.startsWith("/desk/shops") },
      { href: "/desk/catalogue", label: "Catalogue", icon: Package, match: (p) => p.startsWith("/desk/catalogue") },
      { href: "/desk/salesmen", label: "Salesmen", icon: Users, match: (p) => p.startsWith("/desk/salesmen") },
      { href: "/desk/staff", label: "Staff", icon: UserCog, match: (p) => p.startsWith("/desk/staff") },
    ],
  },
];

function NavList({ pathname, attention, onNavigate }: { pathname: string; attention: number; onNavigate?: () => void }) {
  return (
    <nav aria-label="Desk" className="space-y-6">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <p className="eyebrow mb-1.5 px-3">{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = item.match(pathname);
              const n = item.badge === "attention" ? attention : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-[14px] font-medium transition-colors ${
                      active ? "bg-accent-soft text-accent-strong" : "text-ink-2 hover:bg-surface"
                    }`}
                  >
                    <item.icon size={18} aria-hidden strokeWidth={active ? 2.2 : 1.8} className={active ? "text-accent" : "text-muted"} />
                    {item.label}
                    {n > 0 && (
                      <span className="ml-auto min-w-[22px] rounded-full bg-accent px-1.5 py-0.5 text-center text-[11px] font-bold leading-4 text-white tabular-nums">
                        {n > 99 ? "99+" : n}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserBlock({ userName, install, onNavigate }: { userName: string; install: Dict["install"]; onNavigate?: () => void }) {
  const router = useRouter();
  const initial = userName.trim().charAt(0).toUpperCase() || "?";
  return (
    <div className="border-t border-line p-3">
      <div className="flex items-center gap-3 px-1 py-1.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent-strong">{initial}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight">{userName}</p>
          <p className="text-xs text-muted">Order desk</p>
        </div>
      </div>
      <div className="mt-1.5 grid gap-0.5">
        <Link
          href="/desk/account"
          onClick={onNavigate}
          className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-[14px] font-medium text-ink-2 transition-colors hover:bg-surface"
        >
          <KeyRound size={18} aria-hidden strokeWidth={1.8} className="text-muted" />
          Password
        </Link>
        <button
          type="button"
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
            router.replace("/desk/login");
            router.refresh();
          }}
          className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-left text-[14px] font-medium text-ink-2 transition-colors hover:bg-surface"
        >
          <LogOut size={18} aria-hidden strokeWidth={1.8} className="text-muted" />
          Sign out
        </button>
        <div className="[&_button]:min-h-10 [&_button]:rounded-lg [&_button]:px-3 [&_button]:text-[14px] [&_button]:font-medium [&_button]:text-ink-2">
          <DownloadAppButton t={install} variant="menu" />
        </div>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex h-16 shrink-0 items-center px-5">
      <Logo size={30} />
    </div>
  );
}

/**
 * The frame of every desk screen. On a laptop or monitor it is a fixed sidebar, with the day's work
 * above the set-up screens and a live count of orders waiting. On a tablet or phone it folds into a bar
 * with a menu button, so the content gets the whole width.
 */
export function DeskShell({
  userName,
  attention,
  install,
  children,
}: {
  userName: string;
  attention: number;
  install: Dict["install"];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = drawer.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-bg print:hidden lg:flex">
        <Brand />
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-2">
          <NavList pathname={pathname} attention={attention} />
        </div>
        <UserBlock userName={userName} install={install} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-bg/95 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[env(safe-area-inset-top)] backdrop-blur print:hidden lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open the menu"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-surface"
        >
          <Menu size={22} aria-hidden />
        </button>
        <Logo size={28} />
        {attention > 0 && (
          <Link href="/desk" className="ml-auto rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-white">
            {attention} to check
          </Link>
        )}
      </header>

      <dialog
        ref={drawer}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === drawer.current && setOpen(false)}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-hidden bg-bg p-0 text-ink shadow-lg backdrop:bg-ink/45 open:animate-fade-in"
      >
        {open && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between pr-2">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close the menu" className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface">
                <X size={20} aria-hidden />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
              <NavList pathname={pathname} attention={attention} onNavigate={() => setOpen(false)} />
            </div>
            <UserBlock userName={userName} install={install} onNavigate={() => setOpen(false)} />
          </div>
        )}
      </dialog>

      <div className="lg:pl-64 print:pl-0">
        {/* The side padding grows with the screen, and keeps clear of a phone's notch in landscape. */}
        <main className="mx-auto w-full max-w-[1500px] py-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 lg:px-8 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
