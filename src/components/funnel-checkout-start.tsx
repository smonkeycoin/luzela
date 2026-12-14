"use client";

import { CHRISTMAS } from "@/lib/catalog/christmas";
import { useEffect } from "react";
import { trackCommerce } from "@/lib/analytics/client";

export function FunnelCheckoutStart({ sku, productId, quantity, valueCents, christmas }: { christmas?: boolean; sku: string; productId: string; quantity: number; valueCents: number }) {
  useEffect(() => { trackCommerce("begin_checkout", { metadata: christmas ? { campaign_id: CHRISTMAS.id } : undefined, product_sku: sku, product_id: productId, quantity, value_cents: valueCents }, `begin_checkout:${christmas ? CHRISTMAS.id : sku}`); }, [sku, productId, quantity, valueCents, christmas]);
  return null;
}
