import { FeaturedVenues } from "../components/restaurants/FeaturedVenues";
import featuredStyles from "../components/restaurants/FeaturedVenues.module.css";
import { FoodImage } from "../components/commerce/DishCard";
import { ArrowRight, Check, RotateCw, SearchX, ShoppingBag, WifiOff } from "lucide-react";
import { m, type Variants } from "motion/react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { RestaurantGrid } from "../components/restaurants/RestaurantGrid";
import { CatalogSkeleton } from "../components/ui/CatalogSkeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { StatusMessage } from "../components/ui/StatusMessage";
import statusStyles from "../components/ui/StatusMessage.module.css";
import { useDishSearch } from "../hooks/useDishSearch";
import { useNow } from "../hooks/useNow";
import type { RestaurantsState } from "../hooks/useRestaurants";
import { useI18n } from "../i18n/context";
import { readCart, readLastVenue } from "../services/cartStorage";
import type { Restaurant } from "../types/restaurant";
import {
  filterRestaurants,
  filtersFromSearch,
  filtersToSearch,
  hasFilters,
  maxDiscount,
  NO_FILTERS,
  type CatalogFilters,
} from "../utils/catalogFilters";
import { searchRestaurants } from "../utils/searchRestaurants";
import s from "./HomePage.module.css";
import { useContent, useT, type TextKey } from "../i18n/strings";
import { useMoney } from "../i18n/money";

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

/** A pick section with fewer venues leaves most of its row empty, so they join the catalog. */
const MIN_SECTION = 3;
const PICKS = [
  { level: 2, title: "Мы рекомендуем", badge: "Рекомендуем" },
  { level: 1, title: "Топ заведений", badge: "Топ" },
] as const;

const FILTERS: { key: keyof CatalogFilters; label: TextKey }[] = [
  { key: "pickup", label: "Самовывоз" },
  { key: "open", label: "Открыто сейчас" },
  { key: "discount", label: "Со скидкой" },
];

export function HomePage({ state, onRetry, ready, query, onQueryChange }: HomePageProps) {
  const tr = useT();
  const content = useContent();
  const money = useMoney();
  const now = useNow();
  const { t, locale } = useI18n();
  const animate = ready ? "visible" : "hidden";
  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim().length > 0;

  const [filters, setFilters] = useState(() => filtersFromSearch(window.location.search));
  // Keep the filters in the URL so a filtered catalog can be shared or reloaded.
  useEffect(() => {
    const search = filtersToSearch(window.location.search, filters);
    if (search === window.location.search) return;
    const url = window.location.pathname + search + window.location.hash;
    window.history.replaceState(window.history.state, "", url);
  }, [filters]);
  const toggleFilter = (key: keyof CatalogFilters) =>
    setFilters((current) => ({ ...current, [key]: !current[key] }));
  const filtering = searching || hasFilters(filters);

  const all = state.status === "success" ? state.restaurants : null;
  const visible = useMemo(
    () => (all ? filterRestaurants(searchRestaurants(all, deferredQuery), filters, now) : null),
    [all, deferredQuery, filters, now],
  );
  const { results, retry } = useDishSearch(all, deferredQuery, locale);

  // Without filters: carousel (level 3), pick sections with enough venues, then the catalog.
  // Small pick sections are merged into the catalog with a badge on the card.
  const layout = useMemo(() => {
    if (!all) return null;
    const sections: { level: number; title: TextKey; venues: Restaurant[] }[] = [];
    const highlighted: { venue: Restaurant; badge: TextKey }[] = [];
    for (const pick of PICKS) {
      const venues = all.filter((v) => v.promotionLevel === pick.level);
      if (venues.length >= MIN_SECTION) sections.push({ ...pick, venues });
      else highlighted.push(...venues.map((venue) => ({ venue, badge: pick.badge })));
    }
    const catalog = [...highlighted.map((h) => h.venue), ...all.filter((v) => !v.promotionLevel)];
    const badges: Record<string, TextKey> = Object.fromEntries(
      highlighted.map((h) => [h.venue.id, h.badge]),
    );
    return { sections, catalog, badges };
  }, [all]);

  const discount = all ? maxDiscount(all) : 0;
  const grid = filtering ? visible : (layout?.catalog ?? null);
  let summary: string | null = null;
  if (all && all.length > 0 && grid) {
    summary = filtering
      ? t.search.found(grid.length + (searching ? results?.hits.length || 0 : 0))
      : t.count(grid.length);
  }
  const nothingFound =
    all &&
    all.length > 0 &&
    visible?.length === 0 &&
    (!searching || (results && !results.failed && !results.hits.length));

  return (
    <main id="main" className={s.main} tabIndex={-1}>
      {/* The page title comes first in the outline; the carousel and picks sit above the catalog. */}
      <h1 className="visually-hidden">{t.meta.title}</h1>
      <section className={`container ${s.catalog}`} aria-labelledby="catalog-title">
        <ContinueCart venues={all} />
        {all && all.length > 0 && (
          <div className={s.offer}>
            <p className={s.offerText}>
              <strong>{tr("Закажите заранее и заберите без очереди")}</strong>
              {discount > 0 && (
                <span>{tr("Скидка до {n}% на самовывоз").replace("{n}", String(discount))}</span>
              )}
            </p>
            <div className={s.filters} role="group" aria-label={tr("Фильтры заведений")}>
              {FILTERS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filters[key]}
                  onClick={() => toggleFilter(key)}
                >
                  {filters[key] && <Check size={14} strokeWidth={2.4} aria-hidden="true" />}
                  {tr(label)}
                </button>
              ))}
            </div>
          </div>
        )}
        {layout && all && all.length > 0 && !filtering && (
          <>
            <FeaturedVenues venues={all.filter((v) => v.promotionLevel === 3)} />
            {layout.sections.map(({ level, title, venues }) => (
              <section key={level} className={featuredStyles.topSection}>
                <h2>{tr(title)}</h2>
                <RestaurantGrid restaurants={venues} ready={ready} />
              </section>
            ))}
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
        {grid && grid.length > 0 && (
          <RestaurantGrid
            restaurants={grid}
            ready={ready}
            badges={filtering ? undefined : layout?.badges}
          />
        )}
        {searching && results && results.hits.length > 0 && (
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
                  <strong>{content(dish.name)}</strong>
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
        {searching && results?.failed && (
          <StatusMessage
            tone="danger"
            role="alert"
            icon={<WifiOff size={22} strokeWidth={1.9} />}
            title={tr("Не удалось обновить данные. Попробуйте ещё раз.")}
            action={
              <button type="button" className={statusStyles.button} onClick={retry}>
                <RotateCw size={16} strokeWidth={2.2} aria-hidden="true" />
                {tr("Повторить")}
              </button>
            }
          />
        )}
        {nothingFound && (
          <StatusMessage
            icon={<SearchX size={22} strokeWidth={1.9} />}
            title={searching ? t.search.emptyTitle : tr("Под фильтры ничего не подходит")}
            text={searching ? t.search.emptyText(deferredQuery.trim()) : undefined}
            action={
              <button
                type="button"
                className={`${statusStyles.button} ${statusStyles.buttonSecondary}`}
                onClick={() => {
                  onQueryChange("");
                  setFilters(NO_FILTERS);
                }}
              >
                {searching ? t.search.reset : tr("Сбросить фильтры")}
              </button>
            }
          />
        )}
      </section>
    </main>
  );
}

/** "Your cart at X — continue" for the last venue, read from storage without loading the venue. */
function ContinueCart({ venues }: { venues: Restaurant[] | null }) {
  const tr = useT();
  const [saved] = useState(() => {
    const slug = readLastVenue();
    const count = slug ? readCart(slug).reduce((n, line) => n + line.qty, 0) : 0;
    return { slug, count };
  });
  const venue = venues?.find((v) => v.slug === saved.slug);
  if (!venue || saved.count === 0) return null;
  return (
    <a className={s.continueCart} href={venue.menuUrl}>
      <ShoppingBag size={20} aria-hidden="true" />
      <span>
        {tr("Ваша корзина в «{venue}»").replace("{venue}", venue.name)}
        <small>{tr("В корзине: {n}").replace("{n}", String(saved.count))}</small>
      </span>
      <b>
        {tr("Продолжить")}
        <ArrowRight size={16} aria-hidden="true" />
      </b>
    </a>
  );
}
