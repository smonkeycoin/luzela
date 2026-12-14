"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CHRISTMAS as offer } from "@/lib/catalog/christmas";
import { trackCommerce } from "@/lib/analytics/client";
import type { CatalogProduct } from "@/lib/catalog/types";
import styles from "./offer.module.css";

export function Availability({ packs }: { packs: number }) {
  const router = useRouter();
  useEffect(() => {
    const verify = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/christmas", { cache: "no-store" });
        if (response.ok && (await response.json()).maxPacks !== packs) router.refresh();
      } catch { /* Checkout always revalidates against inventory. */ }
    };
    const interval = window.setInterval(verify, 60000);
    const remaining = Date.parse(offer.endsAt) - Date.now();
    const timer = remaining > 0 && remaining < 2147483647 ? window.setTimeout(verify, remaining + 100) : undefined;
    document.addEventListener("visibilitychange", verify);
    window.addEventListener("pageshow", verify);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", verify);
      window.removeEventListener("pageshow", verify);
    };
  }, [packs, router]);
  return null;
}

function GiftLink({ duo, secondary = false }: { duo: CatalogProduct; secondary?: boolean }) {
  return <Link className={styles.cta} prefetch={false}
    href={`/cart?variant=${duo.variant.id}&campaign_id=${offer.id}`}
    onClick={() => trackCommerce("add_to_cart", {
      product_id: duo.id, product_sku: duo.variant.sku, quantity: 1,
      value_cents: offer.priceCents, metadata: { campaign_id: offer.id },
    })}>
    {secondary ? offer.secondary : offer.cta}<ArrowRight size={18} aria-hidden />
  </Link>;
}

export function GiftHero({ duo }: { duo: CatalogProduct }) {
  const hero = useRef<HTMLElement>(null);
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    const metadata = { campaign_id: offer.id };
    trackCommerce("view_campaign", { metadata }, "view_campaign:" + offer.id);
    trackCommerce("view_product", { metadata, product_id: duo.id, product_sku: duo.variant.sku,
      value_cents: offer.priceCents }, "view_product:" + offer.id);
    const section = hero.current;
    const giftSection = document.getElementById("gift-duo");
    if (!section || !giftSection) return;
    const update = () => setSticky(section.getBoundingClientRect().bottom < 0 &&
      giftSection.getBoundingClientRect().top > window.innerHeight);
    const observer = new IntersectionObserver(update);
    observer.observe(section);
    observer.observe(giftSection);
    return () => observer.disconnect();
  }, [duo.id, duo.variant.sku]);

  return <>
    <Availability packs={duo.variant.stock_on_hand} />
    <section ref={hero} className={styles.hero} aria-labelledby="hero-title" data-offer={offer.id}>
      <div className={styles.intro}>
        <p className={styles.edition}>Christmas Edition</p>
        <h1 id="hero-title">{offer.headline.slice(0, -offer.titleAccent.length)}<em>{offer.titleAccent}</em></h1>
        <p className={styles.line}>{offer.subheadline}</p>
      </div>
      <picture className={styles.scene}>
        <source media="(max-width: 767px)" srcSet={offer.assets + "/christmas-hero-mobile.webp"} />
        <Image unoptimized src={offer.assets + "/christmas-hero-desktop.webp"} width={1254} height={1254}
          fetchPriority="high" loading="eager" alt="Dos envases de LUZELA SPF 50 entre listones aqua y esferas doradas" />
      </picture>
      <div className={styles.details}>
        <div className={styles.offer}>
          <strong>2×1</strong>
          <div><p>Dos LUZELAS SPF 50</p><b>${offer.priceCents / 100} MXN</b></div>
        </div>
        <p className={styles.shipping}><Truck size={17} aria-hidden />Envío incluido</p>
        <GiftLink duo={duo} />
        <p className={styles.terms}>{offer.terms}</p>
      </div>
    </section>
    {sticky && <div className={styles.sticky}><GiftLink secondary duo={duo} /></div>}
  </>;
}

export function GiftModule({ duo }: { duo: CatalogProduct }) {
  return <section className={styles.module} id="gift-duo" aria-label={offer.name}>
    <Image src={offer.assets + "/christmas-product-duo.webp"} unoptimized width={460} height={460} alt="Dúo navideño de LUZELA" />
    <div><p className={styles.edition}>Christmas Edition</p><h2>{offer.headline}</h2>
      <p>2×1 · Dos LUZELAS SPF 50 por ${offer.priceCents / 100} MXN</p>
      <p>Envío incluido · Sin código · No acumulable</p>
      <GiftLink secondary duo={duo} />
      <p className={styles.terms}>{offer.terms}</p>
    </div>
  </section>;
}
