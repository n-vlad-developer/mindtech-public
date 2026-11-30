import { allVariants } from "../i18n/locales";
import type { Restaurant } from "../types/restaurant";

/** Lowercase, ё→е, strip diacritics and extra spaces — so "мята", "Мята" and "MYATA" all match. */
export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/ё/g, "е")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function haystack(restaurant: Restaurant): string {
  return normalizeSearch(
    [
      restaurant.name,
      ...allVariants(restaurant.city),
      ...allVariants(restaurant.cuisine),
      ...allVariants(restaurant.description),
      ...allVariants(restaurant.address),
      ...(restaurant.keywords ?? []),
    ].join(" "),
  );
}

/**
 * Client-side search over the loaded catalog, in every language at once.
 * Every word of the query must be found. When the API gains server search,
 * this can be replaced without touching the UI.
 */
export function searchRestaurants(restaurants: Restaurant[], query: string): Restaurant[] {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return restaurants;
  return restaurants.filter((restaurant) => {
    const text = haystack(restaurant);
    return words.every((word) => text.includes(word));
  });
}
