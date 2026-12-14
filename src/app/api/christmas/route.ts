import { storefront } from "@/lib/catalog/christmas-server";

export async function GET() {
  const { duo } = await storefront();
  return Response.json({ maxPacks: duo?.variant.stock_on_hand ?? 0 },
    { headers: { "Cache-Control": "private, no-store" } });
}
