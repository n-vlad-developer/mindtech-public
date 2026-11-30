import type { Bootstrap } from "../types/public-api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/**
 * schema.org Restaurant for a venue page (search engines read it as rich results).
 * Only fields the API actually provides are included.
 */
export function restaurantJsonLd(boot: Bootstrap, pageUrl: string, imageUrl: string) {
  const v = boot.venue;
  const rating = v.review_rating;
  const hours = (v.opening_hours ?? [])
    .filter((d) => !d.closed && d.opens.slice(0, 5) !== d.closes.slice(0, 5))
    .map((d) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${DAYS[d.weekday]}`,
      opens: d.opens.slice(0, 5),
      closes: d.closes.slice(0, 5),
    }));
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: v.name,
    url: pageUrl,
    hasMenu: pageUrl,
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(v.description ? { description: v.description } : {}),
    ...(v.cuisine ? { servesCuisine: v.cuisine } : {}),
    ...(v.address || v.city
      ? {
          address: {
            "@type": "PostalAddress",
            ...(v.address ? { streetAddress: v.address } : {}),
            ...(v.city ? { addressLocality: v.city } : {}),
            addressCountry: "KZ",
          },
        }
      : {}),
    ...(rating?.average != null && rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.average,
            reviewCount: rating.count,
            bestRating: rating.max_stars || 5,
          },
        }
      : {}),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    acceptsReservations: Boolean(boot.features.reservations_enabled),
  };
}
