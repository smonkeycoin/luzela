"use client";

import { CHRISTMAS } from "@/lib/catalog/christmas";
import { useEffect, useMemo, useState } from "react";

const CART_KEY = "luzela_cart";

export type CartItem = {
  variantId: string;
  quantity: number;
};

function readCart(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const parsed = JSON.parse(window.localStorage.getItem(CART_KEY) || "[]") as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistCart(items: CartItem[], key: string) {
  if (key === CHRISTMAS.id) return;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(items));
  }
}

function mergeItems(items: CartItem[]) {
  return items.reduce<CartItem[]>((merged, item) => {
    const existing = merged.find((candidate) => candidate.variantId === item.variantId);
    if (existing) {
      existing.quantity += item.quantity;
      return merged;
    }

    return [...merged, { ...item }];
  }, []);
}

export function useCart(initialItems: CartItem[] = [], key = CART_KEY) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (key === CHRISTMAS.id) return initialItems;
    const stored = readCart();
    return mergeItems([...stored, ...initialItems]).filter((item) => item.quantity > 0);
  });

  // A separate quantity keeps a regular 2X in the saved cart at its original price.
  useEffect(() => {
    if (key !== CHRISTMAS.id) return;
    const quantity = items[0]?.quantity ?? 0;
    const expires = new Date(quantity ? CHRISTMAS.endsAt : 0).toUTCString();
    document.cookie = CHRISTMAS.id + "=" + quantity + "; Path=/; SameSite=Lax; Expires=" + expires;
  }, [items, key]);

  const api = useMemo(
    () => ({
      update(variantId: string, quantity: number, stock: number) {
        const current = items.some((item) => item.variantId === variantId)
          ? items
          : [...items, { variantId, quantity: 1 }];
        const next = current
          .map((item) =>
            item.variantId === variantId
              ? { ...item, quantity: Math.max(1, Math.min(stock, Math.trunc(quantity) || 1)) }
              : item,
          )
          .filter((item) => item.quantity > 0);
        setItems(next);
        persistCart(next, key);
      },
      remove(variantId: string) {
        const next = items.filter((item) => item.variantId !== variantId);
        setItems(next);
        persistCart(next, key);
      },
      clear() {
        setItems([]);
        persistCart([], key);
      },
    }),
    [items, key],
  );

  return { items, ready: true, ...api };
}
