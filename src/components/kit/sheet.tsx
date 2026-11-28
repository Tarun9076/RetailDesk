"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * A sheet that slides up from the bottom on a phone and sits in the middle of the screen on a laptop.
 * It is the browser's own modal dialog, so the keyboard stays inside it, Escape closes it, and the page
 * behind cannot be tapped.
 */
export function Sheet({
  open,
  onClose,
  title,
  closeLabel = "Close",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-0 mt-auto w-full max-w-none overflow-hidden rounded-t-3xl bg-bg p-0 text-ink shadow-lg backdrop:bg-ink/45 open:animate-sheet-in sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {open && (
        <div className="relative flex max-h-[88dvh] flex-col">
          <span aria-hidden className="absolute left-1/2 top-2 h-1 w-9 -translate-x-1/2 rounded-full bg-line-strong sm:hidden" />
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">
            <h2 className="min-w-0 truncate text-lg font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
          {footer && (
            <div className="border-t border-line bg-bg px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>
          )}
        </div>
      )}
    </dialog>
  );
}
