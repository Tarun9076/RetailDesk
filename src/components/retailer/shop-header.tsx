import Link from "next/link";
import { AccountMenu } from "@/components/account-menu";
import { LogoMark } from "@/components/kit/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { getDict } from "@/lib/i18n/server";
import { TopNav } from "./shop-nav";

/**
 * The top of every shop screen: the mark, whose shop this is, the language and Sign out. On a
 * tablet or laptop the tabs sit in the same bar; on a phone they move to the bottom, under the thumb.
 */
export async function ShopHeader({ shopName, signOutTo }: { shopName: string; signOutTo: string }) {
  const { lang, t } = await getDict();
  return (
    <header className="sticky-header sticky top-0 z-30 border-b border-line bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2.5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:gap-3 sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))]">
        <Link href="/catalogue" aria-label={t.common.appName} className="shrink-0 rounded-lg">
          <LogoMark size={32} className="text-accent" />
        </Link>
        <div className="min-w-0 flex-1 md:max-w-[15rem] md:flex-none">
          <p className="truncate text-[15px] font-semibold leading-tight text-ink">{shopName}</p>
          <p className="truncate text-[11px] font-medium leading-tight text-muted">{t.common.appName}</p>
        </div>
        <TopNav t={t.nav} />
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <LanguageToggle lang={lang} />
          <AccountMenu t={t} signOutTo={signOutTo} />
        </div>
      </div>
    </header>
  );
}
