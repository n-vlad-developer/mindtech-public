import { venueCover } from "../utils/venueCover";
import { mediaUrl } from "./api";
import { fetchAllPages } from "./paginate";
import type { Venue } from "../types/public-api";
import type { Restaurant } from "../types/restaurant";
export function mapVenue(v: Venue): Restaurant {
  return {
    id: String(v.id),
    promotionLevel: v.promotion_level ?? (v.is_promoted ? 1 : 0),
    schedule: v.opening_hours,
    timezone: v.timezone,
    slug: v.slug,
    name: v.name,
    city: v.city,
    cuisine: v.cuisine,
    description: v.description,
    address: v.address,
    logoUrl: mediaUrl(v.logo),
    coverUrl: venueCover(v),
    menuUrl: `/${encodeURIComponent(v.slug)}/`,
    pickupAvailable: v.pickup?.available === true,
    promotion:
      v.pickup?.available && Number(v.pickup.discount_percent) > 0
        ? { discountPercent: Number(v.pickup.discount_percent), pickupOnly: true }
        : undefined,
    rating:
      v.review_rating?.average != null
        ? {
            score: v.review_rating.average,
            count: v.review_rating.count,
            minStars: v.review_rating.min_stars,
          }
        : undefined,
  };
}
export async function getCatalog(
  signal?: AbortSignal,
): Promise<{ restaurants: Restaurant[]; live_ticket?: string }> {
  const { items, last } = await fetchAllPages<
    "venues",
    Venue,
    { venues: Venue[]; next_offset: number | null; live_ticket?: string }
  >((offset) => `/api/guest/public/?limit=48&offset=${offset}`, "venues", signal);
  return {
    restaurants: Array.from(new Map(items.map((v) => [v.id, v])).values()).map(mapVenue),
    live_ticket: last?.live_ticket,
  };
}
