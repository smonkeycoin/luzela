import { expect, test } from "@playwright/test";
import { CHRISTMAS as offer } from "../../src/lib/catalog/christmas";

const sizes = [[375,812],[390,844],[430,932],[1440,900]];
const output = "docs/qa/christmas-2026";
for (const [width, height] of sizes) {
  test(`Gift the Glow · ${width}×${height}`, async ({ page, baseURL }) => {
    if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) throw Error("Local QA only");
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    const events: Array<{event_name: string; metadata?: { campaign_id?: string }; is_qa: boolean }> = [];
    // Chromium omits Blob beacon bodies from request inspection. Capture them before dispatch.
    await page.exposeFunction("recordEvent", (body: string) => events.push(JSON.parse(body)));
    await page.addInitScript(() => {
      const send = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = (url, body) => {
        if (url === "/api/analytics" && body instanceof Blob) {
          void body.text().then((window as unknown as { recordEvent: (body: string) => void }).recordEvent);
        }
        return send(url, body);
      };
    });
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", req => {

      if (req.url().endsWith("/api/checkout") || req.url().endsWith("/api/mercadopago/order")) errors.push("Unexpected payment request");
    });
    await page.goto("/?funnel_qa=1&utm_source=instagram&utm_medium=paid_social&utm_campaign=gift_the_glow_2026&utm_content=ribbon");
    await page.evaluate(() => document.fonts.ready);
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole("heading", {name:offer.headline,level:1})).toBeVisible();
    await expect(page.getByText(offer.terms,{exact:true})).toHaveCount(2);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content",/christmas-og.jpg/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content",/Gift the Glow/);
    await expect(page.getByRole("link",{name:offer.cta})).toBeInViewport({ ratio: 1 });
    await expect.poll(() => events.some(e=>e.event_name==="view_campaign")).toBe(true);
    await fits();
    await page.screenshot({path:`${output}/hero-${width}.png`});
    await page.getByRole("link",{name:offer.cta}).click();
    await expect(page.getByRole("heading",{name:offer.name})).toBeVisible();
    await fits();
    const summary = page.locator("aside").filter({hasText:"Resumen"});
    for(const [index,price] of ["459.00","918.00","1,377.00"].entries()){
      if(index) await page.getByRole("button",{name:"Aumentar cantidad"}).click();
      await expect(summary).toContainText(price);
      await expect(page.locator("article")).toContainText(`${(index+1)*2} unidades`);
      await expect(summary).toContainText("Incluido");
    }
    await page.screenshot({path:`${output}/cart-${width}.png`, fullPage:true});
    await page.getByRole("link",{name:"Continuar al checkout"}).click();
    await expect(page.locator("input[name=quantity]")).toHaveValue("3");
    await expect(page.getByRole("button",{name:"Continuar a pago seguro"})).toBeDisabled();
    await expect(page.locator("input[name=campaign_id]")).toHaveValue(offer.id);
    await expect(page.getByTestId("attribution-payload")).toHaveValue(/ribbon/);
    const snapshot = JSON.parse(await page.getByTestId("attribution-payload").inputValue());
    expect(snapshot.last_touch).toMatchObject({source:"instagram",medium:"paid_social",campaign:offer.utm,content:"ribbon"});
    await fits();
    await page.getByLabel("Código de descuento").fill("CHAVOLIN10");
    await page.getByRole("button",{name:"Aplicar"}).click();
    await expect(page.getByText(offer.conflict, {exact:false})).toBeVisible();
    await expect(page.locator("input[name=coupon_code]")).toHaveValue("");
    await page.screenshot({path:`${output}/checkout-${width}.png`,fullPage:true});
    for (const name of ["session_started","view_product","view_cart","add_to_cart","begin_checkout"]) {
      expect(events.filter(e=>e.event_name===name && e.metadata?.campaign_id===offer.id && e.is_qa),name).toHaveLength(1);
    }
    expect(events.some(e=>e.event_name==="purchase")).toBe(false);
    expect(errors).toEqual([]);
  });
}
