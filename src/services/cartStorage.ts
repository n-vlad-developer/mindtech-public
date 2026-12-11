import { appConfig } from "../config/app.config";
import type { CartLine } from "../types/public-api";
import { cents } from "../utils/order";

/** Cart lines are stored per venue and per API origin (test and live carts never mix). */
export const cartStorageKey = (slug: string) => `q1:public-cart:v2:${slug}:${appConfig.apiBaseUrl}`;
const lastVenueKey = `q1:last-venue:${appConfig.apiBaseUrl}`;
/** The venue whose cart was filled most recently (the last venue visited may have none). */
const cartVenueKey = `q1:cart-venue:${appConfig.apiBaseUrl}`;

/** Reads and validates a saved cart; anything malformed is dropped. */
export function readCart(slug: string): CartLine[] {
  try {
    const data = JSON.parse(localStorage.getItem(cartStorageKey(slug)) || "null");
    if (data?.version !== 3 || !Array.isArray(data.lines)) return [];
    return data.lines
      .filter(
        (l: CartLine) =>
          l &&
          typeof l.key === "string" &&
          Number.isInteger(l.item?.id) &&
          Number.isInteger(l.qty) &&
          l.qty >= 1 &&
          l.qty <= 99 &&
          Array.isArray(l.modifiers) &&
          typeof l.comment === "string" &&
          l.comment.length <= 500 &&
          typeof l.item.name === "string" &&
          /^[A-Z]{3}$/.test(l.item.currency) &&
          Number.isInteger(l.item.menu_id) &&
          Number.isFinite(cents(l.item.price)) &&
          l.modifiers.length <= 100 &&
          l.modifiers.every(
            (m) =>
              m &&
              Number.isInteger(m.id) &&
              Number.isInteger(m.qty) &&
              m.qty >= 1 &&
              m.qty <= 99 &&
              typeof m.name === "string" &&
              Number.isFinite(cents(m.price)),
          ),
      )
      .slice(0, 100);
  } catch {
    return [];
  }
}

export function writeCart(slug: string, lines: CartLine[]) {
  try {
    localStorage.setItem(cartStorageKey(slug), JSON.stringify({ version: 3, lines }));
    if (lines.length) localStorage.setItem(cartVenueKey, slug);
    else if (localStorage.getItem(cartVenueKey) === slug) localStorage.removeItem(cartVenueKey);
  } catch {
    /* Checkout enforces persistent owner storage. */
  }
}

/**
 * The cart to offer outside its venue (catalog header, "continue" banner): the most recently
 * filled one, or the last venue's for carts saved before this key existed. Null when empty.
 */
export function readSavedCart(): { slug: string; lines: CartLine[] } | null {
  let slug: string;
  try {
    slug = localStorage.getItem(cartVenueKey) || localStorage.getItem(lastVenueKey) || "";
  } catch {
    return null;
  }
  const lines = slug ? readCart(slug) : [];
  return lines.length ? { slug, lines } : null;
}

export function readLastVenue(): string {
  try {
    return localStorage.getItem(lastVenueKey) || "";
  } catch {
    return "";
  }
}

export function writeLastVenue(slug: string) {
  try {
    localStorage.setItem(lastVenueKey, slug);
  } catch {
    /* Storage is optional for browsing. */
  }
}
