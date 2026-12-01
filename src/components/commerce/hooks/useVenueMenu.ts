import type { TextKey } from "../../../i18n/strings";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../../../i18n/locales";
import { ApiError } from "../../../services/api";
import { watchStatus } from "../../../services/live";
import { getBootstrap, getMenu } from "../../../services/menu.service";
import type { Bootstrap, Category, Item } from "../../../types/public-api";
import { errorText, FAILED } from "../checkout/errors";

/**
 * Venue bootstrap (live-updated) and the items of the selected menu.
 * `onItems` receives every freshly loaded item list (the cart refreshes its copies).
 */
export function useVenueMenu(slug: string, locale: Locale, onItems: (items: Item[]) => void) {
  const [boot, setBoot] = useState<Bootstrap | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuId, setMenuId] = useState<number | null>(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [error, setError] = useState<TextKey | "">("");
  /** The API has no such venue (wrong or outdated link). */
  const [notFound, setNotFound] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [menuAttempt, setMenuAttempt] = useState(0);
  const loadedMenu = useRef("");
  const itemsListener = useRef(onItems);
  useEffect(() => {
    itemsListener.current = onItems;
  });

  useEffect(() => {
    if (!slug) return;
    return watchStatus(
      (signal) => getBootstrap(slug, locale, signal),
      (data) => {
        setBoot(data);
        setMenuId((previous) =>
          data.menus.some((m) => m.id === previous)
            ? previous
            : (data.default_menu_id ?? data.menus[0]?.id ?? null),
        );
        setError("");
        setNotFound(false);
        setLoading(false);
      },
      (e) => {
        setLoading(false);
        if (e instanceof ApiError && e.status === 404) {
          setNotFound(true);
          return true;
        }
        setError(FAILED);
      },
      undefined,
      180000,
      () => setMenuAttempt((n) => n + 1),
    );
  }, [slug, locale, attempt]);

  useEffect(() => {
    if (!slug || menuId === null) return;
    const ac = new AbortController();
    // Reset the previous request view before subscribing to the new menu.
    if (loadedMenu.current !== menuId + ":" + locale) {
      setLoading(true);
      setItems([]);
      setCategories([]);
    }
    getMenu(slug, menuId, locale, ac.signal)
      .then((data) => {
        if (ac.signal.aborted) return;
        loadedMenu.current = menuId + ":" + locale;
        setItems(data.items);
        setCategories(data.categories);
        setLoading(false);
        setError("");
        itemsListener.current(data.items);
      })
      .catch((e) => {
        if (!ac.signal.aborted) {
          setError(errorText(e));
          setLoading(false);
        }
      });
    return () => ac.abort();
  }, [slug, menuId, locale, menuAttempt]);

  const reload = () => {
    setAttempt((n) => n + 1);
    setMenuAttempt((n) => n + 1);
  };

  return { boot, setBoot, items, categories, menuId, setMenuId, loading, error, notFound, reload };
}
