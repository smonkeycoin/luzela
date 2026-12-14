import type { CatalogProduct } from "./types";
import { getAvailablePacks } from "./pack";

export const CHRISTMAS = {
  id: "LUZELA-XMAS-2026",
  enabledKey: "luzela_xmas_2026_enabled",
  startsAt: "2026-12-14T00:00:00-05:00",
  endsAt: "2027-01-08T00:00:00-05:00",
  timezone: "America/Cancun",
  sku: "LUZ-SUMMER-2X",
  inventoryId: "4bcb634c-e03e-480d-a883-76775252e7f2",
  singleSku: "LUZ-SUMMER-1X",
  units: 2,
  priceCents: 45_900,
  referenceCents: 91_800,
  shippingCountry: "MX",
  stackable: false,
  headline: "GIFT THE GLOW",
  titleAccent: "GLOW",
  subheadline: "Una para ti. Otra para alguien especial.",
  name: "GIFT THE GLOW — Christmas Edition",
  itemName: "LUZELA — Gift the Glow Christmas Duo",
  cta: "REGALA LUZELA",
  secondary: "QUIERO MI 2×1",
  terms: "Promoción válida hasta el 7 de enero de 2027 o hasta agotar existencias.",
  conflict: "Esta promoción ya incluye nuestro beneficio navideño y no es acumulable con otros descuentos.",
  unavailable: "El dúo navideño ya no está disponible. Explora las presentaciones de LUZELA.",
  utm: "gift_the_glow_2026",
  assets: "/campaigns/christmas-2026",
} as const;

export function inChristmasWindow(now = Date.now()) {
  return now >= Date.parse(CHRISTMAS.startsAt) && now < Date.parse(CHRISTMAS.endsAt);
}

export function expiredChristmasSession(expiresAt?: string | null, now = Date.now()) {
  return !!expiresAt && !(Date.parse(expiresAt) > now);
}

// Use the commercial 2X variant and its existing physical component. Never write catalog prices.
export function christmasDuo(products: CatalogProduct[], enabled: boolean, now = Date.now()): CatalogProduct | null {
  if (!enabled || !inChristmasWindow(now)) return null;
  const single = products.find(p => p.variant.sku === CHRISTMAS.singleSku)?.variant;
  const duo = products.find(p => p.variant.sku === CHRISTMAS.sku);
  if (!duo || !single || single.units_per_pack !== 1 || single.currency.toLowerCase() !== "mxn" ||
      single.effective_price_cents * CHRISTMAS.units !== CHRISTMAS.referenceCents) return null;
  const v = duo.variant;
  if (v.units_per_pack !== CHRISTMAS.units || v.inventory_variant_id !== CHRISTMAS.inventoryId ||
      v.inventory_variant_id !== single.inventory_variant_id || v.currency.toLowerCase() !== "mxn" ||
      !Number.isInteger(v.physical_stock_on_hand) || !duo.free_shipping) return null;
  const packs = Math.min(10, getAvailablePacks(v.physical_stock_on_hand, CHRISTMAS.units));
  if (packs < 1) return null;
  return {
    ...duo, name: CHRISTMAS.name, description: CHRISTMAS.subheadline,
    variant: {
      ...v, name: "Dos LUZELAS SPF 50", analytics_item_id: CHRISTMAS.id,
      stock_on_hand: packs, stock_label: "Envío incluido",
      price_cents: CHRISTMAS.referenceCents, effective_price_cents: CHRISTMAS.priceCents,
      offer_price_cents: CHRISTMAS.priceCents, offer_active: true,
      discount_cents: CHRISTMAS.referenceCents - CHRISTMAS.priceCents,
      price_per_unit_cents: CHRISTMAS.priceCents / CHRISTMAS.units, unit_price_label: null,
    },
  };
}

export function christmasMetadata(value: unknown) {
  return value === CHRISTMAS.id ? { campaign_id: CHRISTMAS.id } : {};
}
