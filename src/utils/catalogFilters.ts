import type { Restaurant } from "../types/restaurant";
import { openingStatus } from "./opening";

export interface CatalogFilters {
  pickup: boolean;
  open: boolean;
  discount: boolean;
}

export const NO_FILTERS: CatalogFilters = { pickup: false, open: false, discount: false };
export const FILTER_KEYS = ["pickup", "open", "discount"] as const;

export const hasFilters = (f: CatalogFilters) => f.pickup || f.open || f.discount;

/** Reads `?pickup=1&open=1&discount=1` so a filtered catalog can be shared as a link. */
export function filtersFromSearch(search: string): CatalogFilters {
  const params = new URLSearchParams(search);
  return {
    pickup: params.get("pickup") === "1",
    open: params.get("open") === "1",
    discount: params.get("discount") === "1",
  };
}

/** Returns `search` with the filter params replaced; other params (lang, q) are kept. */
export function filtersToSearch(search: string, filters: CatalogFilters): string {
  const params = new URLSearchParams(search);
  for (const key of FILTER_KEYS) {
    if (filters[key]) params.set(key, "1");
    else params.delete(key);
  }
  const next = params.toString();
  return next ? `?${next}` : "";
}

/** "Open now" only keeps venues whose schedule says they are open; unknown hours are excluded. */
export function filterRestaurants(list: Restaurant[], filters: CatalogFilters, now: number) {
  return list.filter(
    (venue) =>
      (!filters.pickup || venue.pickupAvailable) &&
      (!filters.discount || (venue.promotion?.discountPercent ?? 0) > 0) &&
      (!filters.open || openingStatus(venue.schedule, venue.timezone, now)?.closed === false),
  );
}

/** Highest pickup discount in the catalog, for the offer line. */
export const maxDiscount = (list: Restaurant[]) =>
  list.reduce((max, venue) => Math.max(max, venue.promotion?.discountPercent ?? 0), 0);
