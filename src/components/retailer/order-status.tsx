import { Badge, type Tone } from "@/components/kit/badge";
import type { Dict } from "@/lib/i18n/dict";

const TONE: Record<string, Tone> = {
  PLACED: "info",
  ON_HOLD: "warning",
  CONFIRMED: "success",
  EXPORTED: "success",
  CANCELLED: "danger",
};

export function OrderStatus({ status, t }: { status: string; t: Dict["orders"]["status"] }) {
  return <Badge tone={TONE[status] ?? "neutral"}>{t[status as keyof typeof t] ?? status}</Badge>;
}
