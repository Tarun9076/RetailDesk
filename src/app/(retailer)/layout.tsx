import { MotionProvider } from "@/components/kit/motion";
import { CartBar } from "@/components/retailer/cart-bar";
import { CartProvider } from "@/components/retailer/cart-provider";
import { ShopHeader } from "@/components/retailer/shop-header";
import { BottomNav } from "@/components/retailer/shop-nav";
import { requireRetailer } from "@/lib/auth/dal";
import { loadCatalogue } from "@/lib/catalogue";
import { getDict } from "@/lib/i18n/server";

export default async function RetailerLayout({ children }: LayoutProps<"/">) {
  const { retailer } = await requireRetailer();
  const [{ lang, t }, items] = await Promise.all([
    getDict(),
    loadCatalogue(retailer.id),
  ]);
  return (
    <MotionProvider>
      <CartProvider retailerId={retailer.id} items={items} lang={lang}>
        <ShopHeader shopName={retailer.shopName} signOutTo="/login" />
        {/* A centred column that grows with the screen. The bottom padding clears the tab bar and the home indicator on a phone. */}
        <main className="mx-auto w-full max-w-6xl flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 sm:px-6 sm:pt-6 md:pb-12">
          {children}
        </main>
        <CartBar t={t.catalogue} />
        <BottomNav t={t.nav} />
      </CartProvider>
    </MotionProvider>
  );
}
