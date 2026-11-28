import { DeskShell } from "@/components/desk/desk-shell";
import { requireDesk } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { dictionaries } from "@/lib/i18n/dict";

export default async function DeskLayout({ children }: LayoutProps<"/desk">) {
  const user = await requireDesk();
  // The count beside "Orders": what is waiting for the desk right now. It refreshes with the queue.
  const attention = await db.order.count({ where: { status: { in: ["PLACED", "ON_HOLD"] } } });
  // The office works in English whatever language a shopkeeper last chose on this computer.
  return (
    <DeskShell userName={user.name} attention={attention} install={dictionaries.en.install}>
      {children}
    </DeskShell>
  );
}
