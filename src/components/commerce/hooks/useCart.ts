import { useEffect, useState } from "react";
import { readCart, writeCart } from "../../../services/cartStorage";
import type { CartLine, Item, Modifier } from "../../../types/public-api";

const MAX_QTY = 99;
const MAX_LINES = 100;

/** Same dish with the same modifiers and note is one line. */
export const lineKey = (itemId: number, modifiers: { id: number; qty: number }[], note: string) =>
  JSON.stringify([itemId, modifiers.map((m) => [m.id, m.qty]), note]);

/** Cart lines of one venue, persisted in localStorage. */
export function useCart(slug: string) {
  const [lines, setLines] = useState<CartLine[]>(() => readCart(slug));
  useEffect(() => {
    if (slug) writeCart(slug, lines);
  }, [slug, lines]);

  /** Adds `qty` portions; false when the cart would mix currencies or exceed its limits. */
  function add(item: Item, modifiers: (Modifier & { qty: number })[], note: string, qty = 1) {
    if (lines.length > 0 && lines[0].item.currency !== item.currency) return false;
    if (!Number.isInteger(qty) || qty < 1) return false;
    const sorted = [...modifiers].sort((a, b) => a.id - b.id);
    const key = lineKey(item.id, sorted, note);
    const existing = lines.find((l) => l.key === key);
    if (existing ? existing.qty >= MAX_QTY : lines.length >= MAX_LINES) return false;
    setLines((old) => {
      const found = old.find((l) => l.key === key);
      if (found)
        return old.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l));
      if (old.length >= MAX_LINES) return old;
      return [...old, { key, item, qty: Math.min(MAX_QTY, qty), modifiers: sorted, comment: note }];
    });
    return true;
  }

  function change(key: string, delta: number) {
    setLines((old) =>
      old
        .map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + delta) } : l))
        .filter((l) => l.qty > 0),
    );
  }

  /**
   * Refreshes item details from a newly loaded menu but keeps the price and currency the
   * guest saw: checkout compares them with the server and reports changes.
   */
  function syncItems(items: Item[]) {
    setLines((old) =>
      old.map((l) => {
        const item = items.find((i) => i.id === l.item.id);
        return item
          ? { ...l, item: { ...item, price: l.item.price, currency: l.item.currency } }
          : l;
      }),
    );
  }

  const count = lines.reduce((n, l) => n + l.qty, 0);
  return { lines, setLines, count, add, change, clear: () => setLines([]), syncItems };
}
