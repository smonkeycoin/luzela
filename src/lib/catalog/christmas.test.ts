import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { renderOrderConfirmationEmail } from "@/lib/email/templates/order-confirmation";
import { summarizeChristmas } from "@/lib/admin/funnel";
import catalog from "@/components/suncare/preview-catalog.json";
import { CHRISTMAS as gift, christmasDuo } from "./christmas";

describe("Gift the Glow · Cancun", () => {
  const start = Date.parse("2026-12-14T05:00:00Z");
  const end = Date.parse("2027-01-08T05:00:00Z");

  it("uses a half-open interval and fails closed on missing stock or a changed reference price", () => {
    const offer = (now: number) => christmasDuo(catalog.products, true, now);
    expect(offer(start - 1)).toBeNull();
    expect(offer(start)?.variant.effective_price_cents).toBe(45900);
    expect(offer(end - 1)?.variant.units_per_pack).toBe(2);
    expect(offer(end)).toBeNull();
    expect(christmasDuo(catalog.products, false, start)).toBeNull();
    for (const stock of [0,1,2,3,5,6,99]) {
      const products = catalog.products.map(p => ({...p,variant:{...p.variant, physical_stock_on_hand:stock}}));
      expect(christmasDuo(products,true,start)?.variant.stock_on_hand ?? 0).toBe(Math.min(10,Math.floor(stock / 2)));
    }
    const changed = catalog.products.map(p => ({...p,variant:{...p.variant,effective_price_cents:42000}}));
    expect(christmasDuo(changed,true,start)).toBeNull();
  });

  it("renders both email variants with a physical count without sending them", () => {
    const result = renderOrderConfirmationEmail({
      orderNumber:"QA", createdAt:gift.startsAt, totalCents:91800, subtotalCents:183600, discountCents:91800,
      discountLabel:"Descuento Gift the Glow 2×1", shippingCents:0, currency:"mxn", carrierDisplayName:"DHL",
      items:[{name:gift.itemName,quantity:2,unitsPerPack:2,physicalUnits:4,unitPriceCents:45900,subtotalCents:91800}],
    });
    for (const content of [result.html,result.text]) {
      expect(content).toContain(gift.itemName);
      expect(content).toContain("4 Luzelas");
      expect(content).toContain("Incluido");
      expect(content).not.toContain("antes de Navidad");
    }
  });

  it("counts only attributed orders, keeping UTM campaign separate", () => {
    const row = { event_name:"purchase", anonymous_session_id:"abc", order_id:"paid", product_sku:gift.sku,
      quantity:3, value_cents:137700,source:"whatsapp",campaign:gift.utm,ref:null,
      metadata:{campaign_id:gift.id,discount_amount_cents:137700} };
    expect(summarizeChristmas([row,{...row,metadata:null,order_id:"regular"}]))
      .toMatchObject({ sessions:1,packs:3,units:6,revenue:137700,discounts:137700,conversion:"100.00%" });
  });

  it("runs the actual paid-order RPC twice per order for 1, 2 and 3 packs", async () => {
    const db = new PGlite();
    try {
      const migration = readFileSync("supabase/migrations/20260811185757_pack_inventory_engine.sql","utf8");
      const rpc = migration.slice(migration.indexOf("create or replace function public.confirm_paid_order")).split("$$;")[0] + "$$;";
      await db.exec(`
        create table orders(id uuid primary key,status text,payment_status text,paid_at timestamptz,stripe_checkout_session_id text,stripe_payment_intent_id text);
        create table payments(order_id uuid,status text,stripe_checkout_session_id text,stripe_payment_intent_id text);
        create table checkout_sessions(order_id uuid,status text,stripe_payment_intent_id text);
        create table order_items(id uuid default gen_random_uuid(),order_id uuid,variant_id uuid,inventory_variant_id uuid,quantity int,units_per_pack int,physical_units int);
        create table inventory(variant_id uuid primary key,stock_on_hand int,updated_at timestamptz);
        create table inventory_movements(variant_id uuid,order_id uuid,movement_type text,quantity_delta int,reason text,idempotency_key text unique,metadata jsonb);
        ${rpc}
      `);
      const id = crypto.randomUUID();
      await db.query("insert into inventory values($1,12)",[id]);
      for (const quantity of [1,2,3]) {
        const order = crypto.randomUUID();
        await db.query("insert into orders(id,payment_status) values($1,'requires_payment')",[order]);
        await db.query("insert into order_items(order_id,inventory_variant_id,quantity,units_per_pack,physical_units) values($1,$2,$3,2,$4)",[order,id,quantity,quantity*2]);
        for (let replay=0; replay<2; replay++) await db.query("select confirm_paid_order($1,null,null)",[order]);
      }
      expect((await db.query("select quantity_delta from inventory_movements order by quantity_delta desc")).rows)
        .toEqual([-2,-4,-6].map(quantity_delta => ({quantity_delta})));
      expect((await db.query("select stock_on_hand from inventory")).rows).toEqual([{stock_on_hand:0}]);
    } finally { await db.close(); }
  },30000);
});
