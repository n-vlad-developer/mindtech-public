import { publicPath, request } from "./api";
import { fetchAllPages } from "./paginate";
import type { Bootstrap, Category, Item, ModifierGroup } from "../types/public-api";
import type { Locale } from "../i18n/locales";

export const getBootstrap = (slug: string, locale: Locale, signal?: AbortSignal) =>
  request<Bootstrap>(`${publicPath(slug)}?lang=${locale}`, { signal });

export async function getMenu(slug: string, menuId: number, locale: Locale, signal?: AbortSignal) {
  const meta = await request<{ categories: Category[] }>(
    `${publicPath(slug, "menu/")}?menu_id=${menuId}&lang=${locale}`,
    { signal },
  );
  const { items } = await fetchAllPages<"items", Item>(
    (offset) =>
      `${publicPath(slug, "items/")}?menu_id=${menuId}&lang=${locale}&limit=100&offset=${offset}`,
    "items",
    signal,
  );
  return { categories: meta.categories, items };
}

/** Dish search inside one venue (all menus). */
export async function searchMenu(
  slug: string,
  query: string,
  locale: Locale,
  signal?: AbortSignal,
) {
  const q = query.trim().slice(0, 200);
  const { items } = await fetchAllPages<"items", Item>(
    (offset) =>
      `${publicPath(slug, "items/")}?${new URLSearchParams({ lang: locale, q, limit: "100", offset: String(offset) })}`,
    "items",
    signal,
  );
  return items;
}

export const getModifiers = (slug: string, id: number, locale: Locale, signal?: AbortSignal) =>
  request<{ modifier_groups: ModifierGroup[] }>(
    `${publicPath(slug, `items/${id}/modifiers/`)}?lang=${locale}`,
    { signal },
  );
