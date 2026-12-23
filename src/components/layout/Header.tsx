import { API_ENVS, readApiEnv } from "../../config/apiEnv";
import { Suspense, useState } from "react";
import { useSavedVenue } from "../../hooks/useSavedVenue";
import { useI18n } from "../../i18n/context";
import { pickupTerminal, reservationTerminal, totals } from "../../utils/order";
import { readSavedCart } from "../../services/cartStorage";
import type { Restaurant } from "../../types/restaurant";
import { useT, type TextKey } from "../../i18n/strings";
import { useMoney } from "../../i18n/money";
import { m } from "motion/react";
import { ShoppingBag, CalendarDays } from "lucide-react";
import { useCommerce } from "../commerce/commerce-context";
import { LazyOrderPanel } from "../commerce/lazyPanels";
import { navigate, useRoute, venuePath } from "../../app/navigation";

import { LanguageSelect } from "../ui/LanguageSelect";
import { BrandLogo } from "../ui/BrandLogo";
import { SearchField } from "../ui/SearchField";
import s from "./Header.module.css";
interface HeaderProps {
  ready: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  searchMode: "venues" | "dishes";
  /** Catalog venues: the name and pickup discount of a cart kept from another page. */
  venues: Restaurant[] | null;
}
/** Test backend chosen with the hidden footer switch: marked in the sticky header on every page. */
const sandbox = readApiEnv() === "sandbox";
const ORDER_STATUS: Record<string, TextKey> = {
  submitted: "Заказ отправлен",
  accepted: "Принят в работу",
  collected: "Заказ получен",
  cancelled: "Отменён",
};
export function Header({ ready, query, onQueryChange, searchMode, venues }: HeaderProps) {
  const tr = useT();
  const { l } = useI18n();
  const money = useMoney();
  const route = useRoute();
  const {
    count,
    total,
    subtotal,
    discount,
    openCart,
    canOrder,
    currency,
    order,
    openOrder,
    openBooking,
    slug,
    boot,
    reservation,
    elsewhere,
  } = useCommerce();
  const savedBooking = useSavedVenue("booking");
  // A reservation here comes first, then one at another venue, then booking a table here.
  const activeHere = Boolean(reservation && !reservationTerminal(reservation.status));
  const bookedElsewhere = savedBooking && savedBooking !== slug ? savedBooking : "";
  // Booking only while the venue takes it (the backend turns it off without an active shift).
  const canBookHere = Boolean(slug && boot?.features.reservations_enabled === true);
  const booking = activeHere
    ? { mine: true, open: openBooking }
    : bookedElsewhere
      ? { mine: true, open: () => navigate(venuePath(bookedElsewhere, "booking")) }
      : canBookHere
        ? { mine: false, open: openBooking }
        : null;
  const bookingLabel = tr(booking?.mine ? "Моя бронь" : "Бронь стола");

  // The order: the one here, unless it is finished and another venue has one in progress.
  // An order elsewhere opens right here (over the catalog or this venue), without leaving.
  const there = elsewhere.order;
  const hereFirst =
    order && (!pickupTerminal(order.status) || !there || pickupTerminal(there.status));
  const shown = hereFirst ? order : there;
  const shownVenue = hereFirst
    ? boot?.venue.name || ""
    : venues?.find((v) => v.slug === elsewhere.slug)?.name || "";
  const orderActive = Boolean(shown && !pickupTerminal(shown.status));
  const orderStatus = shown ? tr(ORDER_STATUS[shown.status] || "Ожидает подтверждения") : "";
  const orderLabel = shown
    ? [tr("Заказ #{id}", { id: shown.order.id }), shownVenue, orderStatus]
        .filter(Boolean)
        .join(" · ")
    : "";
  // Open for this page only: any navigation (Back included) closes it.
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const thereOpen = openedAt === route.key && Boolean(elsewhere.slug);
  const thereVenue = venues?.find((v) => v.slug === elsewhere.slug);

  // Outside a venue (the catalog) the cart filled at a venue stays in reach until it is empty.
  const kept = slug ? null : readSavedCart();
  // Only while that venue takes orders right now; otherwise the cart waits out of sight.
  const keptVenue = kept
    ? venues?.find((v) => v.slug === kept.slug && v.pickupAvailable)
    : undefined;
  const keptCart =
    kept && keptVenue
      ? (() => {
          const sums = totals(kept.lines, keptVenue.promotion?.discountPercent ?? 0);
          return {
            slug: kept.slug,
            venue: keptVenue.name,
            count: kept.lines.reduce((n, line) => n + line.qty, 0),
            subtotal: sums.subtotal / 100,
            discount: sums.discount / 100,
            total: sums.total / 100,
            currency: kept.lines[0].item.currency,
          };
        })()
      : null;
  return (
    <m.header
      className={s.header}
      initial={{ opacity: 0, y: -8 }}
      animate={ready ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {sandbox && (
        <div className={s.sandbox} role="status">
          {tr("Тестовый режим")} · {API_ENVS.sandbox.host}
        </div>
      )}
      <div className={s.inner}>
        <a
          className={s.brand}
          data-snow="hat"
          href="/"
          aria-label={tr("Q1 Pickup and Delivery by Mind Technology — на главную")}
        >
          <BrandLogo />
        </a>
        <SearchField
          className={s.search}
          value={query}
          onChange={onQueryChange}
          mode={searchMode}
        />
        <div className={s.actions}>
          {count > 0 && canOrder && (
            <button
              className={s.cart}
              onClick={openCart}
              aria-label={`${tr("Корзина")}: ${count}, ${money(total, currency)}${discount > 0 ? " " + tr("со скидкой") : ""}`}
            >
              <ShoppingBag size={18} />
              {discount > 0 && <s className={s.was}>{money(subtotal, currency)}</s>}
              <span>{money(total, currency)}</span>
              <b key={count} className={s.bump}>
                {count}
              </b>
            </button>
          )}
          {keptCart && (
            <button
              className={s.cart}
              onClick={() => navigate(venuePath(keptCart.slug, "cart"))}
              aria-label={`${tr("Ваша корзина в «{venue}»", { venue: keptCart.venue })}: ${keptCart.count}, ${money(keptCart.total, keptCart.currency)}`}
              title={tr("Ваша корзина в «{venue}»", { venue: keptCart.venue })}
            >
              <ShoppingBag size={18} />
              {keptCart.discount > 0 && (
                <s className={s.was}>{money(keptCart.subtotal, keptCart.currency)}</s>
              )}
              <span>{money(keptCart.total, keptCart.currency)}</span>
              <b className={s.bump}>{keptCart.count}</b>
            </button>
          )}
          {/* A reservation in progress (here or elsewhere), or booking while the venue takes it. */}
          {booking && (
            <button
              className={s.account}
              data-mine={booking.mine ? "" : undefined}
              onClick={booking.open}
              aria-label={bookingLabel}
              title={bookingLabel}
            >
              <CalendarDays size={19} />
              <span className={s.accountLabel}>{bookingLabel}</span>
            </button>
          )}
          {shown && (
            <button
              className={`${s.account} ${s.order}`}
              data-mine={orderActive ? "" : undefined}
              data-status={shown.status}
              onClick={hereFirst ? openOrder : () => setOpenedAt(route.key)}
              aria-label={orderLabel}
              title={orderLabel}
            >
              <span className={s.orderIcon} aria-hidden="true">
                <ShoppingBag size={19} />
                <i className={s.dot} />
              </span>
              <span className={s.orderText}>
                <b>{tr("Заказ #{id}", { id: shown.order.id })}</b>
                <small>{orderStatus}</small>
              </span>
            </button>
          )}
          {/* The language switch is always the last, rightmost button. */}
          <LanguageSelect />
        </div>
      </div>
      {thereOpen && (
        <Suspense fallback={null}>
          <LazyOrderPanel
            slug={elsewhere.slug}
            venue={{
              name: thereVenue?.name || elsewhere.slug,
              timezone: thereVenue?.timezone || "Asia/Almaty",
              address: l(thereVenue?.address) || undefined,
            }}
            elsewhere
            order={there}
            error={elsewhere.error}
            refresh={elsewhere.refresh}
            update={elsewhere.setOrder}
            close={() => setOpenedAt(null)}
          />
        </Suspense>
      )}
    </m.header>
  );
}
