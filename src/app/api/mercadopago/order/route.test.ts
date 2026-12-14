import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHRISTMAS } from "@/lib/catalog/christmas";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({ db: vi.fn(), enabled:vi.fn(), provider:vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({createSupabaseAdminClient:mocks.db}));
vi.mock("@/lib/catalog/christmas-server", () => ({christmasEnabled:mocks.enabled}));
vi.mock("@/lib/mercadopago/client", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/mercadopago/client")>(),createMercadoPagoOrder:mocks.provider,
}));

describe("Gift the Glow · Mercado Pago", () => {
  const session = crypto.randomUUID();
  const metadata = { campaign_id:CHRISTMAS.id, inventory_variant_id:"stock", physical_units:4, pack_quantity:2 };
  function submit(stock = 4, expires_at: string | null = null) {
    const rows: Record<string, unknown> = {
      checkout_sessions:{id:session, order_id:"order",metadata,expires_at},
      orders:{metadata,status:"pending_payment",payment_status:"requires_payment"},
      payments:{amount_cents:91800,currency:"mxn"},inventory:{stock_on_hand:stock},
    };
    mocks.db.mockReturnValue({from:(table:string) => ({
      select(){return this},update(){return this},eq(){return this},maybeSingle(){return {data:rows[table]}},
    })});
    return POST(new Request("http://localhost/api/mercadopago/order",{ method:"POST",body:JSON.stringify({
      checkout_session_id:session, token:"test-only-token",payment_method_id:"visa", payment_method_type:"credit_card",
      installments:1,payer:{email:"qa@example.com"},amount:1,
    })}));
  }
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.enabled.mockResolvedValue(true);
    mocks.provider.mockResolvedValue({id:"test",status:"pending"});
  });
  it("blocks expired sessions, the kill switch and low stock before calling the provider", async () => {
    expect((await submit(3)).status).toBe(409);
    expect((await submit(4,"2000-01-01T00:00:00Z")).status).toBe(409);
    mocks.enabled.mockResolvedValue(false);
    expect((await submit()).status).toBe(409);
    expect(mocks.provider).not.toHaveBeenCalled();
  });
  it("sends only the trusted payment amount to a simulated provider", async () => {
    expect((await submit()).status).toBe(200);
    expect(mocks.provider).toHaveBeenCalledWith(expect.objectContaining({
      totalAmount:"918.00", idempotencyKey:"mp-order:"+session,
    }));
  });
});
