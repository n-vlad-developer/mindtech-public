import type { LocalizedText } from "../i18n/locales";

/**
 * Internal frontend model of a venue.
 *
 * This is NOT an approved backend contract. When the real API arrives,
 * map its response to this shape in `services/restaurants.service.ts`
 * so that UI components stay unchanged.
 */
export interface Restaurant {
  promotionLevel?: number;
  schedule?: import("./public-api").Venue["opening_hours"];
  timezone?: string;
  id: string;
  name: string;
  slug: string;
  /** Text fields accept a plain string or per-language values ({ ru, kk, en, zh }). */
  city: LocalizedText;
  /** Venue type or cuisine, e.g. "Lounge-ресторан". */
  cuisine?: LocalizedText;
  description?: LocalizedText;
  address?: LocalizedText;
  logoUrl?: string;
  /** Cover image. Prefer `cover` (responsive sources) when available. */
  coverUrl?: string;
  /** Optional responsive cover sources produced at build time. */
  cover?: ResponsiveImage;
  /** Internal menu URL. */
  menuUrl: string;
  pickupAvailable: boolean;
  isActive: boolean;
  openingHours?: LocalizedText;
  /** Extra search terms (transliterations, alternative names). Not displayed. */
  keywords?: string[];
  /** Current promotion. Will come from the backend. */
  promotion?: RestaurantPromotion;
  /** Guest rating. Will come from the backend; not shown as a number until provided. */
  rating?: RestaurantRating;
}

export interface RestaurantPromotion {
  discountPercent: number;
  /** Discount applies to pickup orders only. */
  pickupOnly?: boolean;
  /** Maximum discount in KZT, if limited. */
  maxAmount?: number;
}

export interface RestaurantRating {
  minStars?: number;
  /** Average score on a 5-point scale. */
  score: number;
  /** Number of reviews. */
  count?: number;
}

export interface ResponsiveImage {
  /** Fallback src (WebP). */
  src: string;
  /** `srcset` for WebP. */
  webpSrcSet?: string;
  /** `srcset` for AVIF. */
  avifSrcSet?: string;
  width: number;
  height: number;
}
