import { FeaturedVenues } from "../components/restaurants/FeaturedVenues";
import featuredStyles from "../components/restaurants/FeaturedVenues.module.css";
import { FoodImage } from "../components/commerce/DishCard";
import { RotateCw, SearchX, WifiOff } from "lucide-react";
import { m, type Variants } from "motion/react";
import { useDeferredValue, useMemo, useEffect, useState, useRef } from "react";
import { RestaurantGrid } from "../components/restaurants/RestaurantGrid";
import { CatalogSkeleton } from "../components/ui/CatalogSkeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { StatusMessage } from "../components/ui/StatusMessage";
import statusStyles from "../components/ui/StatusMessage.module.css";
import type { RestaurantsState } from "../hooks/useRestaurants";
import { useI18n } from "../i18n/context";
import { publicPath, request } from "../services/api";
import type { Item } from "../types/public-api";
import { searchRestaurants } from "../utils/searchRestaurants";
import s from "./HomePage.module.css";
import { useText } from "../i18n/runtime";
import { useMoney } from "../i18n/commerce";

interface HomePageProps {
  state: RestaurantsState;
  onRetry: () => void;
  ready: boolean;
  query: string;
  onQueryChange: (value: string) => void;
}

const intro: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: (step: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.04 + step * 0.07 },
  }),
};

export function HomePage({ state, onRetry, ready, query, onQueryChange }: HomePageProps) {
  const tr = useText();
  const money = useMoney();
  const { t, locale } = useI18n();
  const animate = ready ? "visible" : "hidden";
  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim().length > 0;

  const all = state.status === "success" ? state.restaurants : null;
  const visible = useMemo(
    () => (all ? searchRestaurants(all, deferredQuery) : null),
    [all, deferredQuery],
  );

  const [matches, setMatches] = useState<{
    key: string;
    hits: { slug: string; venue: string; dish: Item }[];
    failed: boolean;
  } | null>(null);
  const [retry, setRetry] = useState(0);
  const key = locale + ":" + deferredQuery.trim();
  const searchCache = useRef(new Map<string, { slug: string; venue: string; dish: Item }[]>());
  useEffect(() => {
    if (!all || !deferredQuery.trim()) return;
    const ac = new AbortController();
    const timer = setTimeout(async () => {
      const hits: { slug: string; venue: string; dish: Item }[] = [];
      let failed = false;
      for (const venue of all) {
        if (ac.signal.aborted) return;
        try {
          const cacheKey = venue.slug + ":" + key;
          const cached = searchCache.current.get(cacheKey);
          if (cached) {
            hits.push(...cached);
            continue;
          }
          const venueHits: typeof hits = [];
          let offset: number | null = 0;
          const seen = new Set<number>();
          while (offset !== null && !seen.has(offset)) {
            seen.add(offset);
            const params = new URLSearchParams({
              lang: locale,
              q: deferredQuery.trim(),
              limit: "100",
              offset: String(offset),
            });
            const page: { items: Item[]; next_offset: number | null } = await request(
              publicPath(venue.slug, "items/") + "?" + params,
              { signal: ac.signal },
            );
            venueHits.push(
              ...page.items.map((dish) => ({ slug: venue.slug, venue: venue.name, dish })),
            );
            offset = page.next_offset;
          }
          hits.push(...venueHits);
          if (searchCache.current.size >= 40) searchCache.current.clear();
          searchCache.current.set(cacheKey, venueHits);
        } catch {
          failed = true;
        }
      }
      if (!ac.signal.aborted) setMatches({ key, hits, failed });
    }, 400);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [key, all, deferredQuery, locale, retry]);
  const results = searching && matches?.key === key ? matches : null;
  let summary: string | null = null;
  if (all && all.length > 0 && visible) {
    summary = searching
      ? t.search.found(visible.length + (results?.hits.length || 0))
      : t.count(all.length);
  }

  return (
    <main id="main" className={s.main} tabIndex={-1}>
      {/* The page title comes first in the outline; the carousel and picks sit above the catalog. */}
      <h1 className="visually-hidden">{t.meta.title}</h1>
      <section className={`container ${s.catalog}`} aria-labelledby="catalog-title">
        {all && all.length > 0 && !searching && (
          <>
            <FeaturedVenues venues={all.filter((v) => v.promotionLevel === 3)} />
            {[
              { level: 2, title: "Мы рекомендуем" },
              { level: 1, title: "Топ заведений" },
            ].map(({ level, title }) => {
              const venues = all.filter((v) => v.promotionLevel === level);
              return (
                venues.length > 0 && (
                  <section key={level} className={featuredStyles.topSection}>
                    <h2>{tr(title)}</h2>
                    <RestaurantGrid restaurants={venues} ready={ready} />
                  </section>
                )
              );
            })}
          </>
        )}
        <div className={s.head}>
          <div className={s.headCopy}>
            <m.h2
              id="catalog-title"
              className={s.title}
              variants={intro}
              custom={0}
              initial="hidden"
              animate={animate}
            >
              {tr("Каталог заведений")}
            </m.h2>
            <m.p className={s.text} variants={intro} custom={1} initial="hidden" animate={animate}>
              {tr("Выберите место для вкусного дня")}
            </m.p>
          </div>
          {summary && (
            <m.p
              className={s.count}
              aria-live="polite"
              variants={intro}
              custom={2}
              initial="hidden"
              animate={animate}
            >
              {summary}
            </m.p>
          )}
        </div>

        {state.status === "loading" && <CatalogSkeleton />}
        {state.status === "error" && <ErrorState onRetry={onRetry} />}
        {all && all.length === 0 && <EmptyState />}
        {visible && visible.length > 0 && (
          <RestaurantGrid
            restaurants={searching ? visible : visible.filter((v) => !v.promotionLevel)}
            ready={ready}
          />
        )}
        {results && results.hits.length > 0 && (
          <section className={`${featuredStyles.topSection} ${s.dishSection}`}>
            <h2>{tr("Блюда")}</h2>
            <div className={s.dishResults}>
              {results.hits.map(({ slug, venue, dish }) => (
                <a
                  key={slug + ":" + dish.id}
                  href={"/" + encodeURIComponent(slug) + "/?q=" + encodeURIComponent(dish.name)}
                >
                  <div className={s.resultPhoto}>
                    <FoodImage dish={dish} />
                  </div>
                  <strong>{tr(dish.name)}</strong>
                  <small>{venue}</small>
                  <b>{money(Number(dish.price), dish.currency)}</b>
                </a>
              ))}
            </div>
          </section>
        )}
        {searching && !results && all && (
          <p role="status" className={s.searchStatus}>
            {tr("Загружаем меню…")}
          </p>
        )}
        {results?.failed && (
          <StatusMessage
            tone="danger"
            role="alert"
            icon={<WifiOff size={22} strokeWidth={1.9} />}
            title={tr("Не удалось обновить данные. Попробуйте ещё раз.")}
            action={
              <button
                type="button"
                className={statusStyles.button}
                onClick={() => setRetry((n) => n + 1)}
              >
                <RotateCw size={16} strokeWidth={2.2} aria-hidden="true" />
                {tr("Повторить")}
              </button>
            }
          />
        )}
        {all &&
          all.length > 0 &&
          visible?.length === 0 &&
          results &&
          !results.failed &&
          !results.hits.length && (
            <StatusMessage
              icon={<SearchX size={22} strokeWidth={1.9} />}
              title={t.search.emptyTitle}
              text={t.search.emptyText(deferredQuery.trim())}
              action={
                <button
                  type="button"
                  className={`${statusStyles.button} ${statusStyles.buttonSecondary}`}
                  onClick={() => onQueryChange("")}
                >
                  {t.search.reset}
                </button>
              }
            />
          )}
      </section>
    </main>
  );
}
