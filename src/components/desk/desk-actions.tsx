"use client";

import { TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ErrorNote, inputStyles, labelStyles } from "@/components/ui";

type Action = "CONFIRM" | "RELEASE" | "CANCEL";

export function DeskActions({
  orderId,
  status,
  overByLabel,
}: {
  orderId: string;
  status: "PLACED" | "ON_HOLD" | "CONFIRMED" | "EXPORTED" | "CANCELLED";
  overByLabel: string | null; // e.g. "₹5,617.69", shown when releasing a credit hold
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  async function run(action: Action, note?: string) {
    setError(null);
    setBusy(action);
    try {
      const res = await fetch(`/api/desk/orders/${orderId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      if (res.ok) {
        router.refresh();
        setCancelling(false);
        return;
      }
      setError(
        res.status === 409
          ? "Someone already changed this order. The page has been refreshed."
          : "That did not work. Please try again.",
      );
      if (res.status === 409) router.refresh();
    } catch {
      setError("No connection. Please try again.");
    }
    setBusy(null);
  }

  if (status === "EXPORTED" || status === "CANCELLED") return null;

  return (
    <section
      aria-label="Decide"
      className={`rounded-2xl border p-4 shadow-xs sm:p-5 ${status === "ON_HOLD" ? "border-amber-300 bg-amber-50" : "border-line bg-bg"}`}
    >
      {status === "ON_HOLD" && (
        <p className="mb-3.5 flex items-start gap-2.5 text-sm font-medium text-amber-900">
          <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0" />
          <span>
            This order is{overByLabel ? ` ${overByLabel}` : ""} over the shop&apos;s credit limit. Releasing it means you accept that risk. Your
            name is recorded.
          </span>
        </p>
      )}

      {!cancelling ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          {status === "PLACED" && (
            <Button type="button" size="md" inline disabled={busy !== null} onClick={() => run("CONFIRM")}>
              {busy === "CONFIRM" ? "Confirming…" : "Confirm order"}
            </Button>
          )}
          {status === "ON_HOLD" && (
            <Button type="button" size="md" inline variant="warning" disabled={busy !== null} onClick={() => run("RELEASE")}>
              {busy === "RELEASE" ? "Releasing…" : "Release hold and confirm"}
            </Button>
          )}
          <Button type="button" size="md" inline variant="secondary" disabled={busy !== null} onClick={() => setCancelling(true)}>
            Cancel order
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <label htmlFor="reason" className={labelStyles}>
            Reason for cancelling (kept in the order history)
          </label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value.slice(0, 300))}
            rows={2}
            className={`${inputStyles} py-3`}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" size="md" inline variant="danger" disabled={busy !== null || reason.trim().length < 3} onClick={() => run("CANCEL", reason)}>
              {busy === "CANCEL" ? "Cancelling…" : "Confirm cancellation"}
            </Button>
            <Button type="button" size="md" inline variant="secondary" disabled={busy !== null} onClick={() => setCancelling(false)}>
              Keep order
            </Button>
          </div>
          <p className="text-xs text-muted">The reserved stock goes back on the shelf.</p>
        </div>
      )}

      {error && (
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
    </section>
  );
}
