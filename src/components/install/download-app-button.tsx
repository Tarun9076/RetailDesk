"use client";

import { Download, Laptop, Smartphone } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/kit/sheet";
import type { Dict } from "@/lib/i18n/dict";
import { useInstall } from "./install-provider";

type Tab = "android" | "ios" | "desktop";

function stepsFor(tab: Tab, t: Dict["install"]): string[] {
  return tab === "ios" ? t.stepsIos : tab === "android" ? t.stepsAndroid : t.stepsDesktop;
}

/**
 * A button that is always there until the app is installed. Where the browser
 * allows it, one tap opens its own install dialog. Where it does not (iPhone,
 * or Chrome before it is ready), it shows the exact steps for that device.
 */
export function DownloadAppButton({
  t,
  variant = "header",
}: {
  t: Dict["install"];
  variant?: "header" | "block" | "menu";
}) {
  const { known, installed, canPrompt, platform, prompt } = useInstall();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("desktop");
  const [busy, setBusy] = useState(false);
  const [stuck, setStuck] = useState(false);

  if (!known || installed) return null;

  async function onClick() {
    if (canPrompt) {
      const result = await prompt();
      if (result !== "unavailable") return;
    }
    // No one-tap install here (an iPhone, or the browser is not ready): show the steps, opened on this device's tab.
    setTab(platform === "ios" ? "ios" : platform === "android" ? "android" : "desktop");
    setStuck(false);
    setOpen(true);
  }

  // The same button inside the dialog. If the browser has become ready since, it installs now;
  // if not, the steps above are the way, and we say so instead of doing nothing.
  async function installNow() {
    if (!canPrompt) {
      setStuck(true);
      return;
    }
    setBusy(true);
    const result = await prompt();
    setBusy(false);
    if (result === "unavailable") setStuck(true);
    else setOpen(false);
  }

  const trigger =
    variant === "block"
      ? "flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-accent px-5 text-base font-medium text-accent hover:bg-accent-soft"
      : variant === "menu"
        ? "flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px] text-ink hover:bg-surface"
        : "flex min-h-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium text-accent hover:bg-accent-soft sm:border sm:border-accent/30 sm:px-4";

  return (
    <>
      {/* aria-label keeps the name when the text is hidden on a narrow phone */}
      <button type="button" onClick={onClick} className={trigger} aria-haspopup="dialog" aria-label={t.download}>
        <Download size={18} aria-hidden className={variant === "menu" ? "text-muted" : ""} />
        <span className={variant === "header" ? "hidden sm:inline" : ""}>{t.download}</span>
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t.sheetTitle}
        closeLabel={t.close}
        footer={
          <div className="space-y-2">
            {stuck && <p role="status" className="text-sm text-amber-800">{t.noOneTap}</p>}
            <button
              type="button"
              onClick={installNow}
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-base font-semibold text-white shadow-xs transition-colors hover:bg-accent-strong disabled:opacity-60"
            >
              <Download size={18} aria-hidden />
              {busy ? t.installing : t.downloadNow}
            </button>
          </div>
        }
      >
        <p className="text-muted">{t.sheetIntro}</p>

        {/* Phone and computer instructions are both here, opened on the one this device is. */}
        <div role="tablist" aria-label={t.sheetTitle} className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-surface p-1">
          {(
            [
              ["android", t.tabAndroid, Smartphone],
              ["ios", t.tabIos, Smartphone],
              ["desktop", t.tabDesktop, Laptop],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors ${
                tab === id ? "bg-bg text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              <Icon size={15} aria-hidden />
              {label}
            </button>
          ))}
        </div>

        <ol className="mt-4 space-y-3" role="tabpanel">
          {stepsFor(tab, t).map((step, i) => (
            <li key={step} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </Sheet>
    </>
  );
}
