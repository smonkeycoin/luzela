import { cache } from "react";
import { isVisualSuncarePreview } from "@/components/suncare/preview-mode";
import preview from "@/components/suncare/preview-catalog.json";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { CHRISTMAS, christmasDuo, inChristmasWindow } from "./christmas";
import { getActiveProducts } from "./get-active-products";
import type { CatalogProduct } from "./types";

export function visualPreview() {
  return isVisualSuncarePreview(process.env.VERCEL_ENV, process.env.NEXT_PUBLIC_SUPABASE_URL);
}

// This switch is read for each request, never cached across requests. Absence or failure means off.
export async function christmasEnabled() {
  if (!inChristmasWindow() || process.env.VERCEL_ENV === "preview") return false;
  const db = createSupabaseAdminClient();
  if (!db) return false;
  const { data, error } = await db.from("app_settings").select("value")
    .eq("key", CHRISTMAS.enabledKey).maybeSingle();
  return !error && data?.value === true;
}

export const storefront = cache(async () => {
  const previewOnly = visualPreview();
  const [catalog, enabled] = await Promise.all([
    previewOnly ? { products: preview.products, error: undefined } : getActiveProducts(),
    previewOnly ? process.env.LUZELA_XMAS_PREVIEW !== "off" : christmasEnabled(),
  ]);
  // Keep the single in the source catalog for the reference price and stock checks.
  const duo = christmasDuo(catalog.products, enabled);
  const products = duo ? catalog.products.filter(p => p.variant.sku !== CHRISTMAS.singleSku) : catalog.products;
  return { ...catalog, products, previewOnly, duo };
});

// No preview fixtures on the mutation path.
export async function verifyChristmasProduct(product: CatalogProduct, quantity: number) {
  if (!await christmasEnabled()) return null;
  const { products, error } = await getActiveProducts();
  if (error) return null;
  const duo = christmasDuo(products, true);
  return duo && duo.variant.id === product.variant.id && duo.variant.stock_on_hand >= quantity &&
    product.variant.inventory_variant_id === duo.variant.inventory_variant_id &&
    product.variant.physical_stock_on_hand >= quantity * CHRISTMAS.units ? duo : null;
}

// A restock must not restart a campaign that has sold out. Only touch an existing enabled switch.
export async function closeSoldOutChristmas(inventoryId: string) {
  if (inventoryId !== CHRISTMAS.inventoryId || !inChristmasWindow() || process.env.VERCEL_ENV === "preview") return;
  try {
    const db = createSupabaseAdminClient();
    if (!db) return;
    const { data, error } = await db.from("inventory").select("stock_on_hand").eq("variant_id", inventoryId).maybeSingle();
    if (error) throw error;
    if (Number.isInteger(data?.stock_on_hand) && data?.stock_on_hand < CHRISTMAS.units) {
      const result = await db.from("app_settings").update({ value: false }).eq("key", CHRISTMAS.enabledKey).eq("value", true);
      if (result.error) throw result.error;
    }
  } catch {
    // A failed switch update cannot interrupt payment confirmation. All entry points also check stock.
    console.warn("christmas_sellout_switch_failed");
  }
}
