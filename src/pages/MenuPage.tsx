import { venueCover } from "../utils/venueCover";
import { useOpeningStatus } from "../hooks/useOpeningStatus";
import { Suspense, useEffect, useState } from "react";
import { LazyReviewPanel, preloadVenueDialogs, whenIdle } from "../components/commerce/lazyPanels";
import {
  ArrowLeft,
  ShoppingBag,
  Tag,
  SearchX,
  CalendarDays,
  MapPin,
  Clock,
  Star,
  UtensilsCrossed,
  Store,
} from "lucide-react";
import { useCommerce } from "../components/commerce/commerce-context";
import { DishCard } from "../components/commerce/DishCard";
import { ScrollRow } from "../components/ui/ScrollRow";
import { useContent, useT } from "../i18n/strings";
import { useI18n } from "../i18n/context";
import { mediaUrl } from "../services/api";
import { searchMenu } from "../services/menu.service";
import { pageUrl, useDocumentMeta } from "../hooks/useDocumentMeta";
import { restaurantJsonLd } from "../utils/structuredData";
import { venuePath } from "../app/routes";
import type { Item } from "../types/public-api";
import { reservationTerminal } from "../utils/order";
import s from "../components/commerce/Commerce.module.css";
export function MenuPage({ query }: { query: string }) {
  const {
    boot,
    items,
    categories,
    menuId,
    selectMenu,
    loading,
    error,
    notFound,
    reload,
    canOrder,
    order,
    openOrder,
    openBooking,
    slug,
    reservation,
  } = useCommerce();
  const activeReservation =
    reservation && !reservationTerminal(reservation.status) ? reservation : null;
  const tr = useT();
  const content = useContent();
  const cover = boot ? venueCover(boot.venue) : "";
  const hours = useOpeningStatus(boot?.venue.opening_hours, boot?.venue.timezone);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [failedCover, setFailedCover] = useState("");
  const { locale } = useI18n();
  const venueUrlPath = venuePath(slug);
  useDocumentMeta({
    title: boot
      ? `${boot.venue.name} — ${tr(canOrder ? "меню и самовывоз" : "меню")} | Q1`
      : notFound
        ? `${tr("Заведение не найдено")} | Q1`
        : tr("Q1 Самовывоз — заведения Караганды"),
    description:
      (boot && (boot.venue.welcome_text?.[locale] || boot.venue.description)) ||
      tr("Каталог заведений Караганды. Выберите заведение и откройте его меню в Q1."),
    path: venueUrlPath,
    noindex: notFound,
    structuredData: boot
      ? restaurantJsonLd(
          boot,
          pageUrl(venueUrlPath),
          cover || mediaUrl(boot.venue.logo),
          items.length
            ? [{ name: boot.menus.find((m) => m.id === menuId)?.name ?? "", categories, items }]
            : [],
        )
      : null,
  });
  const [selected, setSelected] = useState<{ menu: number | null; id: number | null }>({
    menu: null,
    id: null,
  });
  const category = selected.menu === menuId ? selected.id : null;
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [search, setSearch] = useState<{
    query: string;
    locale: string;
    items: Item[];
    error: boolean;
  } | null>(null);
  const searching = Boolean(query.trim());
  // Dialogs are separate chunks; fetch them while the guest is reading the menu.
  useEffect(() => whenIdle(preloadVenueDialogs), []);
  useEffect(() => {
    if (!query.trim()) return;
    const ac = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const found = await searchMenu(slug, query, locale, ac.signal);
        if (!ac.signal.aborted) setSearch({ query, locale, items: found, error: false });
      } catch {
        if (!ac.signal.aborted) setSearch({ query, locale, items: [], error: true });
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [query, locale, slug, searchAttempt]);
  const visible = searching
    ? search?.query === query && search.locale === locale
      ? search.items
      : []
    : items.filter((d) => category === null || d.category_id === category);
  const pending = searching ? search?.query !== query || search?.locale !== locale : loading;
  // The venue has no dishes at all, as opposed to a search or category with no matches.
  const emptyMenu = !searching && !loading && !error && items.length === 0;
  if (!boot && notFound)
    return (
      <main className={`container ${s.menuPage}`} id="main">
        <div className={s.empty}>
          <Store />
          <h1>{tr("Заведение не найдено")}</h1>
          <p>{tr("Ссылка устарела или в ней опечатка. Выберите заведение из каталога.")}</p>
          <a className={s.secondary} href="/">
            <ArrowLeft size={16} />
            {tr("Все заведения")}
          </a>
        </div>
      </main>
    );
  if (!boot)
    return (
      <main className={`container ${s.menuPage}`} id="main">
        <a className={s.back} href="/">
          <ArrowLeft size={16} />
          {tr("Все заведения")}
        </a>
        <div className={s.empty} role="status">
          {error || tr("Загружаем меню…")}
          {error && (
            <button
              className={s.secondary}
              onClick={() => {
                reload();
                setSearchAttempt((n) => n + 1);
              }}
            >
              {tr("Повторить")}
            </button>
          )}
        </div>
      </main>
    );
  const rating = boot.venue.review_rating;
  return (
    <main id="main" className={`container ${s.menuPage}`} tabIndex={-1}>
      <a className={s.back} href="/">
        <ArrowLeft size={17} />
        {tr("Все заведения")}
      </a>
      <section
        className={s.venueHero}
        data-snow="cap"
        data-closed={hours.closed}
        data-has-cover={Boolean(cover && failedCover !== cover)}
      >
        {cover && failedCover !== cover && (
          <div className={s.venueCover}>
            <img src={cover} alt="" fetchPriority="high" onError={() => setFailedCover(cover)} />
          </div>
        )}
        <div className={s.venueInfo}>
          <span className={s.eyebrow}>Q1 · {tr(canOrder ? "Самовывоз" : "Меню заведения")}</span>
          <div className={s.venueTitle}>
            {boot.venue.logo && <img src={mediaUrl(boot.venue.logo)} alt="" />}
            <h1>{boot.venue.name}</h1>
          </div>
          <p>{boot.venue.welcome_text?.[locale] || boot.venue.description}</p>
          <div className={s.heroTags}>
            {hours.label && <span>{hours.label}</span>}
            {boot.venue.address && (
              <span>
                <MapPin size={15} />
                {boot.venue.address}
              </span>
            )}
            {canOrder && (
              <span>
                <ShoppingBag size={15} />
                {tr("Только самовывоз")}
              </span>
            )}
            {canOrder && Number(boot.pickup.discount_percent) > 0 && (
              <span>
                <Tag size={15} />−{boot.pickup.discount_percent}% {tr("на всё меню")}
              </span>
            )}
            {rating?.average != null && (
              <span className={s.venueRating}>
                <Star size={16} fill="currentColor" aria-hidden="true" />{" "}
                <b>{Number(rating.average).toFixed(1)}</b>
              </span>
            )}
          </div>
        </div>
      </section>
      {reviewOpen && (
        <Suspense fallback={null}>
          <LazyReviewPanel slug={slug} venue={boot.venue.name} close={() => setReviewOpen(false)} />
        </Suspense>
      )}
      <div className={s.venueActions}>
        <button className={s.secondary} onClick={() => setReviewOpen(true)}>
          <Star size={17} />
          {tr("Оценить заведение")}
        </button>
        {/* Booking while the venue takes it (active shift); a reservation in progress stays reachable. */}
        {(boot.features.reservations_enabled || activeReservation) && (
          <button className={s.secondary} onClick={openBooking}>
            <CalendarDays size={18} />
            {activeReservation ? `${tr("Моя бронь")} #${activeReservation.id}` : tr("Бронь стола")}
          </button>
        )}
        {order && (
          <button className={s.secondary} onClick={openOrder}>
            <Clock size={18} />
            {tr("Мои заказы")} #{order.order.id}
          </button>
        )}
      </div>
      {!canOrder && (
        <div className={s.viewOnly}>
          <ShoppingBag size={20} />
          <div>
            <strong>{tr("Меню доступно для просмотра")}</strong>
            <p>{tr("Сейчас заведение не принимает заказы на самовывоз")}</p>
          </div>
        </div>
      )}
      <div className={s.menuHeading}>
        <div>
          <span className={s.eyebrow}>{tr("ВЫБИРАЙТЕ ВКУСНОЕ")}</span>
          <h2>{tr("Меню")}</h2>
        </div>
        <span className={s.muted}>
          {pending || emptyMenu ? "" : tr("Найдено: {n}", { n: visible.length })}
        </span>
      </div>
      {boot.menus.length > 1 && (
        <nav className={s.menuTabs} aria-label={tr("Выберите меню")}>
          {boot.menus.map((m) => (
            <button key={m.id} aria-pressed={m.id === menuId} onClick={() => selectMenu(m.id)}>
              {content(m.name)}
            </button>
          ))}
        </nav>
      )}
      {!searching && !emptyMenu && (
        <ScrollRow
          className={s.categories}
          label={tr("Категории меню")}
          backLabel={tr("Прокрутить категории назад")}
          forwardLabel={tr("Прокрутить категории вперёд")}
          activeKey={category}
        >
          <button
            aria-pressed={category === null}
            onClick={() => setSelected({ menu: menuId, id: null })}
          >
            {tr("Все категории")}
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              aria-pressed={category === c.id}
              onClick={() => setSelected({ menu: menuId, id: c.id })}
            >
              {content(c.name)}
            </button>
          ))}
        </ScrollRow>
      )}
      {(error || (searching && search?.error)) && (
        <p className={s.notice} role="alert">
          {error || tr("Не удалось обновить данные. Попробуйте ещё раз.")}{" "}
          <button
            className={s.secondary}
            onClick={() => {
              reload();
              setSearchAttempt((n) => n + 1);
            }}
          >
            {tr("Повторить")}
          </button>
        </p>
      )}
      {pending ? (
        <div className={s.dishGrid} aria-label={tr("Загружаем меню…")}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={s.menuSkeleton} />
          ))}
        </div>
      ) : (
        <div className={s.dishGrid}>
          {visible.map((d) => (
            <DishCard key={d.id} dish={d} />
          ))}
        </div>
      )}
      {emptyMenu ? (
        <div className={s.empty}>
          <UtensilsCrossed />
          <h3>{tr("Заведение пока не добавило меню")}</h3>
          <p>{tr("Загляните позже или выберите другое заведение.")}</p>
          <a className={s.secondary} href="/">
            <ArrowLeft size={16} />
            {tr("Все заведения")}
          </a>
        </div>
      ) : (
        !pending &&
        !visible.length && (
          <div className={s.empty}>
            <SearchX />
            <h3>{tr("Блюда не найдены")}</h3>
            <p>{tr("Попробуйте другой запрос или категорию.")}</p>
          </div>
        )
      )}
    </main>
  );
}
