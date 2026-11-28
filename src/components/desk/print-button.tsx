"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex min-h-12 items-center gap-2 rounded-lg border border-line-strong bg-bg px-5 text-sm font-semibold transition-colors hover:bg-surface print:hidden"
    >
      <Printer size={16} aria-hidden /> Print
    </button>
  );
}
