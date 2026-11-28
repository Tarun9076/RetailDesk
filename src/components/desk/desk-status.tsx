import { Badge, type Tone } from "@/components/kit/badge";

const LABEL: Record<string, string> = {
  PLACED: "To check",
  ON_HOLD: "On hold",
  CONFIRMED: "Confirmed",
  EXPORTED: "Exported",
  CANCELLED: "Cancelled",
};

const TONE: Record<string, Tone> = {
  PLACED: "info",
  ON_HOLD: "warning",
  CONFIRMED: "success",
  EXPORTED: "neutral",
  CANCELLED: "danger",
};

export function DeskStatus({ status }: { status: string }) {
  return <Badge tone={TONE[status] ?? "neutral"}>{LABEL[status] ?? status}</Badge>;
}
