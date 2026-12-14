"use client";

import { CHRISTMAS } from "@/lib/catalog/christmas";
import Link from "next/link";
import { MANUAL_CART_CODE_KEY } from "@/lib/collabs/manual-cart-code";
import { CheckoutPromoField, CheckoutPromoProvider, CheckoutPromoTotals, useCheckoutPromo } from "./checkout-promo";

function ContinueToCheckout({ variant, quantity, christmas }: { variant: string; quantity: number; christmas: boolean }) {
  const promo = useCheckoutPromo();
  return (
    <Link
      href={`/checkout?variant=${variant}&quantity=${quantity}${christmas ? "&campaign_id=" + CHRISTMAS.id : ""}`}
      aria-disabled={promo?.pending}
      onClick={(event) => {
        if (promo?.pending) { event.preventDefault(); return; }
        if (christmas) return;
        try {
          sessionStorage.removeItem(MANUAL_CART_CODE_KEY);
          if (promo?.quote) sessionStorage.setItem(MANUAL_CART_CODE_KEY, JSON.stringify({
            variant, code: promo.quote.code, appliedAt: Date.now(),
          }));
        } catch { /* Checkout still accepts manual entry if storage is unavailable. */ }
      }}
      className="focus-ring mt-6 inline-flex h-12 w-full items-center justify-center bg-[var(--ink)] px-5 text-sm font-semibold text-white aria-disabled:opacity-50"
    >
      Continuar al checkout
    </Link>
  );
}

export function CartPromoSummary({ variant, quantity, price, currency, christmas = false }: {
  christmas?: boolean;
  variant: string; quantity: number; price: number; currency: string;
}) {
  return (
    <CheckoutPromoProvider christmas={christmas} key={variant} variant={variant} initialQuantity={quantity} quantityOverride={quantity}>
      <dl className="mt-4 grid gap-4 text-sm">
        <CheckoutPromoTotals unitPrice={price} shipping={0} currency={currency} />
      </dl>
      {christmas ? <p className="mt-5 text-xs leading-5">{CHRISTMAS.conflict}</p> : <div className="mt-5"><CheckoutPromoField /></div>}
      <ContinueToCheckout christmas={christmas} variant={variant} quantity={quantity} />
    </CheckoutPromoProvider>
  );
}
