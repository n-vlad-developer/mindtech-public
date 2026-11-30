import type { LocalizedText } from "../i18n/locales";
import type { Venue } from "./public-api";

/**
 * Venue as the catalog cards use it.
 *
 * Built from the public API `Venue` in `services/restaurants.service.ts`,
 * so that UI components do not depend on the wire format.
 */
export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  /** 3 — banner carousel, 2 — "Мы рекомендуем", 1 — "Топ заведений", 0 — catalog. */
  promotionLevel?: number;
  schedule?: Venue["opening_hours"];
  timezone?: string;
  /** Text fields accept a plain string or per-language values ({ ru, kk, en, zh }). */
  city: LocalizedText;
  /** Venue type or cuisine, e.g. "Европейская". */
  cuisine?: LocalizedText;
  description?: LocalizedText;
  address?: LocalizedText;
  logoUrl?: string;
  coverUrl?: string;
  /** Internal menu URL. */
  menuUrl: string;
  pickupAvailable: boolean;
  promotion?: RestaurantPromotion;
  rating?: RestaurantRating;
}

export interface RestaurantPromotion {
  discountPercent: number;
  /** Discount applies to pickup orders only. */
  pickupOnly?: boolean;
}

export interface RestaurantRating {
  minStars?: number;
  /** Average score on a 5-point scale. */
  score: number;
  /** Number of reviews. */
  count?: number;
}
