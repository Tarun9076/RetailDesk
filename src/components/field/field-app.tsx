"use client";

import { CloudOff, LogOut, RefreshCw, Store, ClipboardList, TriangleAlert, WifiOff } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DownloadAppButton } from "@/components/install/download-app-button";
import { LogoMark } from "@/components/kit/logo";
import { Button } from "@/components/ui";
import { timeAgo } from "@/lib/field/ago";
import { isStale, isUnsent, type QueuedOrder } from "@/lib/field/queue";
import {
  getActiveUser,
  getPendingLogout,
  listQueue,
  loadSnapshot,
  pruneQueue,
  setActiveUser,
  setPendingLogout,
  wipeForSignOut,
  type ActiveUser,
} from "@/lib/field/store";
import { downloadSnapshot, flushQueue, storeSnapshot } from "@/lib/field/sync";
import type { FieldSnapshot } from "@/lib/field/types";
import { LANG_COOKIE, dictionaries, fmt, type Lang } from "@/lib/i18n/dict";
import { fieldDictionaries, type FieldDict } from "@/lib/i18n/field";
import { FieldContext, type FieldContextValue } from "./field-context";
import { OrdersView } from "./orders-view";
import { ShopView } from "./shop-view";
import { ShopsView } from "./shops-view";

type Phase = "loading" | "ready" | "needs_connection" | "signed_out";

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getHash = () => window.location.hash;
const getServerHash = () => "";

function parseRoute(hash: string): { name: "shops" } | { name: "orders" } | { name: "shop"; id: string; cart: boolean } {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "orders") return { name: "orders" };
  if (parts[0] === "shop" && parts[1]) return { name: "shop", id: decodeURIComponent(parts[1]), cart: parts[2] === "cart" };
  return { name: "shops" };
}

// The language lives in a cookie the server also reads. Reading it here, and switching it here, lets the
// salesman app change language with no connection, even when the page itself came from the phone's cache.
const LANG_EVENT = "rd-lang";
const subscribeLang = (cb: () => void) => {
  window.addEventListener(LANG_EVENT, cb);
  return () => window.removeEventListener(LANG_EVENT, cb);
};
const readLang = (): Lang => (document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=(\\w+)`))?.[1] === "hi" ? "hi" : "en");

/** The app opens in the language the server chose; the cookie then takes over. */
export function FieldApp({ initialLang }: { initialLang: Lang }) {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => initialLang);
  const dict = dictionaries[lang];
  const t = dict.catalogue;
  const tInstall = dict.install;
  const appName = dict.common.appName;
  const signOutLabel = dict.common.signOut;
  const f = fieldDictionaries[lang];
  const ago = (iso: string | null) => timeAgo(iso, new Date(), f);
  // Keep the page's own language tag right for screen readers, whichever way the language was set.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  function switchLang() {
    const next: Lang = lang === "hi" ? "en" : "hi";
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new Event(LANG_EVENT));
  }

  const [phase, setPhase] = useState<Phase>("loading");
  const [user, setUser] = useState<ActiveUser | null>(null);
  const [snapshot, setSnapshot] = useState<FieldSnapshot | null>(null);
  const [queue, setQueue] = useState<QueuedOrder[]>([]);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const userRef = useRef<ActiveUser | null>(null);
  const syncingRef = useRef(false);

  const hash = useSyncExternalStore(subscribeHash, getHash, getServerHash);
  const route = parseRoute(hash);

  const go = useCallback((h: string) => {
    window.location.hash = h;
  }, []);

  const reloadQueue = useCallback(async () => {
    const u = userRef.current;
    if (!u) return;
    setQueue(await listQueue(u.id));
  }, []);

  /** Sends waiting orders, then downloads fresh shops, prices, stock and credit. */
  const syncNow = useCallback(async () => {
    const u = userRef.current;
    if (!u || syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      const flushed = await flushQueue(u.id, () => void reloadQueue());
      await reloadQueue();
      if (flushed.stoppedBecause === "offline") return setOnline(false);
      if (flushed.stoppedBecause === "signed_out") return setPhase("signed_out");
      const res = await downloadSnapshot();
      if (res.ok && res.snapshot.salesman.id === u.id) {
        await storeSnapshot(u.id, res.snapshot);
        setSnapshot(res.snapshot);
        setOnline(true);
      } else if (!res.ok && res.reason === "offline") {
        setOnline(false);
      } else if (!res.ok && res.reason === "signed_out") {
        setPhase("signed_out");
      }
      await pruneQueue(u.id);
      await reloadQueue();
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [reloadQueue]);

  // Start-up: finish an offline sign-out, work out who is signed in, load their data.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (await getPendingLogout()) {
          const ok = await fetch("/api/auth/logout", { method: "POST" }).then((r) => r.ok).catch(() => false);
          if (ok) {
            await setPendingLogout(false);
            window.location.replace("/sales/login");
          } else if (alive) setPhase("signed_out");
          return;
        }

        const res = navigator.onLine ? await downloadSnapshot() : ({ ok: false, reason: "offline" } as const);
        const active = await getActiveUser();
        if (!alive) return;

        if (res.ok) {
          const me = res.snapshot.salesman;
          // A different salesman on this phone: the last one's shops and prices go. Their unsent orders stay, unreadable to anyone else.
          if (active && active.id !== me.id) await wipeForSignOut(active.id);
          await storeSnapshot(me.id, res.snapshot);
          await setActiveUser(me);
          userRef.current = me;
          setUser(me);
          setSnapshot(res.snapshot);
          setOnline(true);
        } else if (res.reason === "signed_out") {
          window.location.replace("/sales/login");
          return;
        } else {
          setOnline(false);
          const stored = active ? await loadSnapshot(active.id) : null;
          if (!active || !stored) return setPhase("needs_connection");
          userRef.current = active;
          setUser(active);
          setSnapshot(stored);
        }
        await reloadQueue();
        setPhase("ready");
        if (res.ok) void syncNow();
      } catch {
        if (alive) setPhase("needs_connection"); // storage blocked (for example a private window)
      }
    })();
    return () => {
      alive = false;
    };
  }, [reloadQueue, syncNow]);

  // Come back online, or return to the app: send what is waiting.
  useEffect(() => {
    if (phase !== "ready") return;
    const goOnline = () => {
      setOnline(true);
      void syncNow();
    };
    const goOffline = () => setOnline(false);
    const visible = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void syncNow();
    };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    document.addEventListener("visibilitychange", visible);
    // Browsers do not always announce that the signal is back (weak or captive networks), so while offline we simply try again often.
    const timer = setInterval(visible, online ? 3 * 60_000 : 15_000);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      document.removeEventListener("visibilitychange", visible);
      clearInterval(timer);
    };
  }, [phase, syncNow, online]);

  // Ask the service worker to keep this screen's own files, so the app opens with no signal.
  useEffect(() => {
    if (phase !== "ready" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
      .then((reg) => {
        const urls = performance
          .getEntriesByType("resource")
          .map((e) => e.name)
          .filter((n) => n.includes("/_next/static/"));
        reg.active?.postMessage({ type: "WARM", urls: [...new Set(urls)] });
      })
      .catch(() => undefined);
  }, [phase]);

  const unsent = useMemo(() => queue.filter(isUnsent), [queue]);
  const attention = useMemo(() => queue.filter((o) => o.status === "needs_attention"), [queue]);

  async function doSignOut() {
    if (!user) return;
    setSigningOut(true);
    await wipeForSignOut(user.id);
    const ok = await fetch("/api/auth/logout", { method: "POST" }).then((r) => r.ok).catch(() => false);
    if (!ok) {
      // No signal: the cookie cannot be cleared yet. Remember to do it the next time the app is online.
      await setPendingLogout(true);
      userRef.current = null;
      setUser(null);
      setSnapshot(null);
      setConfirmSignOut(false);
      setSigningOut(false);
      setPhase("signed_out");
      return;
    }
    window.location.replace("/sales/login");
  }

  if (phase === "loading") {
    return <div className="grid min-h-dvh place-items-center text-muted" aria-busy="true">{f.loading}</div>;
  }

  if (phase === "needs_connection" || phase === "signed_out" || !user || !snapshot) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <CloudOff size={40} aria-hidden className="text-muted" />
        <h1 className="mt-4 text-xl font-semibold">{phase === "signed_out" ? f.signedOutTitle : f.connectTitle}</h1>
        <p className="mt-2 text-muted">{phase === "signed_out" ? f.signedOutBody : f.connectBody}</p>
        <div className="mt-6 w-full">
          <Button type="button" onClick={() => window.location.reload()}>
            {f.tryAgain}
          </Button>
        </div>
      </div>
    );
  }

  const ctx: FieldContextValue = { lang, t, f, snapshot, queue, online, syncing, syncNow, reloadQueue, go };
  const stale = isStale(snapshot.syncedAt);

  const topTab = (active: boolean) =>
    `relative flex items-center gap-2 px-3 text-sm font-semibold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full ${
      active ? "text-ink after:bg-accent" : "text-muted after:bg-transparent hover:text-ink"
    }`;
  const bottomTab = (active: boolean) =>
    `flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold leading-tight transition-colors ${active ? "text-accent" : "text-muted"}`;
  const unseen = unsent.length + attention.length;
  const onOrders = route.name === "orders";

  return (
    <FieldContext.Provider value={ctx}>
      <header className="sticky-header sticky top-0 z-30 border-b border-line bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:px-6">
          <LogoMark size={32} className="shrink-0 text-accent" />
          <div className="min-w-0 flex-1 md:flex-none md:pr-4">
            <p className="truncate text-[15px] font-semibold leading-tight">{user.name}</p>
            <p className="truncate text-[11px] font-medium leading-tight text-muted">{appName} · {f.salesmanRole}</p>
          </div>
          {/* The same two tabs sit in the header on a tablet or laptop, and at the bottom on a phone. */}
          <nav aria-label={f.navAria} className="ml-1 hidden flex-1 items-stretch gap-1 md:flex">
            <button type="button" className={topTab(!onOrders)} onClick={() => go("#/")}>
              <Store size={18} aria-hidden /> {f.navShops}
            </button>
            <button type="button" className={topTab(onOrders)} onClick={() => go("#/orders")}>
              <ClipboardList size={18} aria-hidden /> {f.navOrders}
              {unseen > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{unseen}</span>}
            </button>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <SyncPill f={f} ago={ago} online={online} syncing={syncing} unsent={unsent.length} syncedAt={snapshot.syncedAt} onTap={() => void syncNow()} />
            <div className="hidden min-[420px]:block">
              <DownloadAppButton t={tInstall} />
            </div>
            {/* One button showing the other language, so the header still fits a 320 px phone. */}
            <button
              type="button"
              onClick={switchLang}
              lang={lang === "hi" ? "en" : "hi"}
              aria-label={lang === "hi" ? "Switch to English" : "हिन्दी में बदलें"}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-line-strong bg-bg px-2 text-[13px] font-semibold text-ink-2 hover:bg-surface"
            >
              {lang === "hi" ? "EN" : "हिं"}
            </button>
            <button
              type="button"
              onClick={() => (unsent.length > 0 || attention.length > 0 ? setConfirmSignOut(true) : void doSignOut())}
              className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-ink-2 transition-colors hover:bg-surface"
            >
              <LogOut size={16} aria-hidden className="text-muted" />
              {signOutLabel}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label={f.navAria}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-2">
          <button type="button" className={bottomTab(!onOrders)} onClick={() => go("#/")} aria-current={!onOrders ? "page" : undefined}>
            <span className={`flex h-7 w-14 items-center justify-center rounded-full ${!onOrders ? "bg-accent-soft" : ""}`}>
              <Store size={21} aria-hidden strokeWidth={!onOrders ? 2.2 : 1.8} />
            </span>
            {f.navShops}
          </button>
          <button type="button" className={bottomTab(onOrders)} onClick={() => go("#/orders")} aria-current={onOrders ? "page" : undefined}>
            <span className={`relative flex h-7 w-14 items-center justify-center rounded-full ${onOrders ? "bg-accent-soft" : ""}`}>
              <ClipboardList size={21} aria-hidden strokeWidth={onOrders ? 2.2 : 1.8} />
              {unseen > 0 && (
                <span className="absolute right-2.5 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-bg">
                  {unseen}
                </span>
              )}
            </span>
            {f.navOrders}
          </button>
        </div>
      </nav>

      {!online && (
        <p role="status" className="flex items-center justify-center gap-2 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
          <WifiOff size={16} aria-hidden /> {f.offlineBanner}
        </p>
      )}
      {stale && (
        <p role="status" className="flex items-center justify-center gap-2 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
          <TriangleAlert size={16} aria-hidden /> {fmt(f.staleBanner, { ago: ago(snapshot.syncedAt) })}
        </p>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-28 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-5 sm:px-6">
        {route.name === "orders" ? (
          <OrdersView />
        ) : route.name === "shop" ? (
          <ShopView shopId={route.id} showCart={route.cart} />
        ) : (
          <ShopsView />
        )}
      </main>

      {confirmSignOut && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="so-title">
          <div className="w-full max-w-md rounded-2xl bg-bg p-5 shadow-lg animate-sheet-in">
            <h2 id="so-title" className="text-lg font-semibold">
              {fmt(unsent.length === 1 ? f.unsentTitleOne : f.unsentTitleMany, { n: unsent.length })}
            </h2>
            <p className="mt-2 text-sm text-muted">{f.signOutBody}</p>
            <div className="mt-5 space-y-2">
              {online && (
                <Button
                  type="button"
                  disabled={syncing}
                  onClick={async () => {
                    await syncNow();
                    setConfirmSignOut(false);
                  }}
                >
                  {syncing ? f.sendingEllipsis : f.sendThemNow}
                </Button>
              )}
              <Button type="button" variant="ghost" disabled={signingOut} onClick={() => void doSignOut()}>
                {f.signOutKeep}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirmSignOut(false)}>
                {f.staySignedIn}
              </Button>
            </div>
          </div>
        </div>
      )}
    </FieldContext.Provider>
  );
}

function SyncPill({
  f,
  ago,
  online,
  syncing,
  unsent,
  syncedAt,
  onTap,
}: {
  f: FieldDict;
  ago: (iso: string | null) => string;
  online: boolean;
  syncing: boolean;
  unsent: number;
  syncedAt: string;
  onTap: () => void;
}) {
  const label = syncing
    ? f.pillSyncing
    : !online
      ? unsent > 0
        ? fmt(f.pillOfflineUnsent, { n: unsent })
        : f.pillOffline
      : unsent > 0
        ? fmt(f.pillToSend, { n: unsent })
        : fmt(f.pillSynced, { ago: ago(syncedAt) });
  const tone = !online ? "bg-amber-100 text-amber-900" : unsent > 0 ? "bg-amber-100 text-amber-900" : "bg-accent-soft text-accent";
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={syncing || !online}
      aria-label={fmt(f.pillAria, { label })}
      className={`flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold ${tone}`}
    >
      <RefreshCw size={14} aria-hidden className={syncing ? "animate-spin" : ""} />
      <span className="hidden min-[400px]:inline whitespace-nowrap">{label}</span>
    </button>
  );
}
