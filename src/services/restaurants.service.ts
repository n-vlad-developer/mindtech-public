import { venueCover } from "../utils/venueCover";
import { mediaUrl, request } from "./api";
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
    isActive: true,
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
  let offset: number | null = 0;
  const venues: Venue[] = [];
  let ticket: string | undefined;
  const seen = new Set<number>();
  while (offset !== null) {
    if (seen.has(offset)) throw new Error("Invalid pagination");
    seen.add(offset);
    const page: { venues: Venue[]; next_offset: number | null; live_ticket?: string } =
      await request(`/api/guest/public/?limit=48&offset=${offset}`, { signal });
    venues.push(...page.venues);
    ticket = page.live_ticket;
    offset = page.next_offset;
  }
  return {
    restaurants: Array.from(new Map(venues.map((v) => [v.id, v])).values()).map(mapVenue),
    live_ticket: ticket,
  };
}
export async function getRestaurants(signal?: AbortSignal) {
  return (await getCatalog(signal)).restaurants;
}
