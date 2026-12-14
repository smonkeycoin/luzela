import { cookies } from "next/headers";
import { PublicFooter } from "@/components/public-footer";
import { PublicHeader } from "@/components/public-header";
import { CartView } from "@/components/cart-view";
import { storefront } from "@/lib/catalog/christmas-server";
import { CHRISTMAS } from "@/lib/catalog/christmas";
import { Availability } from "@/components/christmas/offer";
import Link from "next/link";

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string; quantity?: string; campaign_id?: string }>;
}) {
  const params = await searchParams;
  const { products, duo, previewOnly } = await storefront();
  const saved = Number((await cookies()).get(CHRISTMAS.id)?.value);
  const resume = !params.variant && !!duo && Number.isInteger(saved) && saved > 0;
  const christmas = params.campaign_id === CHRISTMAS.id || resume;
  const variant = resume ? duo?.variant.id : params.variant;
  const expired = christmas && (!duo || variant !== duo.variant.id);
  const parsedQuantity = Number(params.quantity || (christmas && saved ? saved : 1));
  const initialItems =
    variant && Number.isInteger(parsedQuantity) && parsedQuantity > 0
      ? [{ variantId: variant, quantity: Math.min(parsedQuantity, christmas ? duo?.variant.stock_on_hand || 1 : 10) }]
      : [];

  return (
    <main className="min-h-screen">
      <PublicHeader />
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Carrito
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight text-[var(--ink)]">
          Revisa tu pedido.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)]">
          Ajusta cantidades, revisa subtotales y continúa al checkout seguro.
        </p>
        <div className="mt-8">
          {expired ? <div role="alert">{CHRISTMAS.unavailable} <Link href="/#tienda" className="underline">Ver tienda</Link></div> :
            christmas && duo ? <>
              <Availability packs={duo.variant.stock_on_hand} />
              {previewOnly && <p className="mb-4">Vista previa · Inventario de referencia · Pagos deshabilitados</p>}
              <CartView key={CHRISTMAS.id + duo.variant.stock_on_hand} products={[duo]} initialItems={initialItems} christmas />
            </> : <CartView key="regular" products={previewOnly ? [] : products} initialItems={initialItems} />}
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}
