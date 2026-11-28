import { DownloadAppButton } from "@/components/install/download-app-button";
import { Logo, LogoMark } from "@/components/kit/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ProductArt } from "@/components/retailer/product-art";
import { getDict } from "@/lib/i18n/server";

/** Three of the drawn packs the catalogue uses, so the sign-in page already looks like the product. */
const PACKS = [
  { name: "Cream biscuit 200 g", brand: "Annapurna Foods", tilt: "-rotate-6", lift: "translate-y-2" },
  { name: "Detergent powder 1 kg", brand: "SafaiPlus", tilt: "rotate-0", lift: "-translate-y-3" },
  { name: "Tea leaf 250 g", brand: "Chaikhana Teas", tilt: "rotate-6", lift: "translate-y-3" },
];

/**
 * The frame shared by every sign-in screen. On a laptop the left side is the brand: the name, one line
 * about what the app does, and some of the packs. On a phone that side folds away and the form stands alone.
 */
export async function AuthShell({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getDict();
  return (
    <main className="grid min-h-dvh lg:grid-cols-[5fr_6fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-accent-strong p-12 text-white lg:flex">
        <span className="inline-flex items-center gap-2.5">
          <LogoMark size={34} light />
          <span className="text-xl font-bold tracking-tight">{t.common.appName}</span>
        </span>
        <div>
          <div className="mb-10 flex items-end gap-2" aria-hidden>
            {PACKS.map((p) => (
              <div key={p.name} className={`w-32 rounded-2xl bg-white/95 p-3 shadow-lg ${p.tilt} ${p.lift}`}>
                <ProductArt name={p.name} brand={p.brand} />
              </div>
            ))}
          </div>
          <p className="max-w-sm text-3xl font-bold leading-tight">{t.common.tagline}</p>
        </div>
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
        <span aria-hidden className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/5" />
      </aside>

      <section className="flex min-h-dvh flex-col px-4 pb-8 pt-4 sm:px-8">
        <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 lg:max-w-none lg:justify-end">
          <span className="lg:hidden">
            <Logo size={30} />
          </span>
          <div className="flex items-center gap-1">
            <DownloadAppButton t={t.install} />
            <LanguageToggle lang={lang} />
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </section>
    </main>
  );
}
