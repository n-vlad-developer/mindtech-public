import { useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import { publicPath, request } from "../services/api";
import type { Item } from "../types/public-api";
import type { Restaurant } from "../types/restaurant";

export interface DishHit {
  slug: string;
  venue: string;
  dish: Item;
}

/** Venues searched at the same time; keeps the burst well under the API rate limit. */
const CONCURRENCY = 4;
/** First page only: the catalog shows a preview, the full list is inside the venue menu. */
const PER_VENUE = 20;

/**
 * Dish search across every venue of the catalog.
 *
 * Temporary: the API has no global search yet (backend task B1), so each venue is
 * queried separately. Replace the body with one request to the search endpoint.
 */
export function useDishSearch(venues: Restaurant[] | null, query: string, locale: Locale) {
  const q = query.trim();
  const key = locale + ":" + q;
  const [state, setState] = useState<{ key: string; hits: DishHit[]; failed: boolean } | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0);
  const cache = useRef(new Map<string, DishHit[]>());

  useEffect(() => {
    if (!venues || !q) return;
    const ac = new AbortController();
    const timer = setTimeout(async () => {
      const results: DishHit[][] = new Array(venues.length);
      let failed = false;
      let next = 0;
      const worker = async () => {
        while (next < venues.length && !ac.signal.aborted) {
          const index = next++;
          const venue = venues[index];
          const cacheKey = venue.slug + ":" + key;
          const cached = cache.current.get(cacheKey);
          if (cached) {
            results[index] = cached;
            continue;
          }
          try {
            const params = new URLSearchParams({ lang: locale, q, limit: String(PER_VENUE) });
            const page: { items: Item[] } = await request(
              publicPath(venue.slug, "items/") + "?" + params,
              { signal: ac.signal },
            );
            const hits = page.items.map((dish) => ({ slug: venue.slug, venue: venue.name, dish }));
            if (cache.current.size >= 60) cache.current.clear();
            cache.current.set(cacheKey, hits);
            results[index] = hits;
          } catch {
            if (!ac.signal.aborted) failed = true;
          }
        }
      };
      await Promise.all(Array.from({ length: CONCURRENCY }, worker));
      if (!ac.signal.aborted) setState({ key, hits: results.flat().filter(Boolean), failed });
    }, 400);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [venues, q, key, locale, attempt]);

  return {
    /** null while the current query is still loading. */
    results: q && state?.key === key ? state : null,
    retry: () => setAttempt((n) => n + 1),
  };
}
