import { publicPath, request } from "./api";
import type { Bootstrap, Category, Item, ModifierGroup } from "../types/public-api";
import type { Locale } from "../i18n/locales";
export const getBootstrap = (slug: string, locale: Locale, signal?: AbortSignal) =>
  request<Bootstrap>(`${publicPath(slug)}?lang=${locale}`, { signal });
export async function getMenu(slug: string, menuId: number, locale: Locale, signal?: AbortSignal) {
  const meta = await request<{ categories: Category[] }>(
    `${publicPath(slug, "menu/")}?menu_id=${menuId}&lang=${locale}`,
    { signal },
  );
  let offset: number | null = 0;
  const items: Item[] = [];
  const seen = new Set<number>();
  while (offset !== null) {
    if (seen.has(offset)) throw new Error("Invalid pagination");
    seen.add(offset);
    const page: { items: Item[]; next_offset: number | null } = await request(
      `${publicPath(slug, "items/")}?menu_id=${menuId}&lang=${locale}&limit=100&offset=${offset}`,
      { signal },
    );
    items.push(...page.items);
    offset = page.next_offset;
  }
  return { categories: meta.categories, items };
}
export const getModifiers = (slug: string, id: number, locale: Locale, signal?: AbortSignal) =>
  request<{ modifier_groups: ModifierGroup[] }>(
    `${publicPath(slug, `items/${id}/modifiers/`)}?lang=${locale}`,
    { signal },
  );
