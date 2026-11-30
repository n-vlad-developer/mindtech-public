import { request } from "./api";

/** Shape of every paginated public list: the items field plus `next_offset` (null on the last page). */
type Page<K extends string, T> = { [key in K]: T[] } & { next_offset: number | null };

/**
 * Loads every page of an offset-paginated endpoint.
 * `url(offset)` builds the request path; a repeated offset is treated as a broken API response.
 * Returns the merged items and the last page (for fields like `live_ticket`).
 */
export async function fetchAllPages<K extends string, T, P extends Page<K, T> = Page<K, T>>(
  url: (offset: number) => string,
  field: K,
  signal?: AbortSignal,
): Promise<{ items: T[]; last: P | null }> {
  const items: T[] = [];
  const seen = new Set<number>();
  let offset: number | null = 0;
  let last: P | null = null;
  while (offset !== null) {
    if (seen.has(offset)) throw new Error("Invalid pagination");
    seen.add(offset);
    const page: P = await request<P>(url(offset), { signal });
    items.push(...page[field]);
    last = page;
    offset = page.next_offset;
  }
  return { items, last };
}
