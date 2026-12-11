import { API_ENVS, readApiEnv } from "../../config/apiEnv";
import { useSavedBooking } from "../../hooks/useSavedBooking";
import { reservationTerminal, totals } from "../../utils/order";
import { readSavedCart } from "../../services/cartStorage";
import type { Restaurant } from "../../types/restaurant";
import { useT } from "../../i18n/strings";
import { useMoney } from "../../i18n/money";
import { m } from "motion/react";
import { ShoppingBag, CalendarDays } from "lucide-react";
import { useCommerce } from "../commerce/commerce-context";
import { navigate, venuePath } from "../../app/navigation";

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
export function Header({ ready, query, onQueryChange, searchMode, venues }: HeaderProps) {
  const tr = useT();
  const money = useMoney();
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
  } = useCommerce();
  const savedBooking = useSavedBooking();
  // A reservation here comes first, then one at another venue, then booking a table here.
  const activeHere = Boolean(reservation && !reservationTerminal(reservation.status));
  const elsewhere = savedBooking && savedBooking !== slug ? savedBooking : "";
  const canBookHere = Boolean(slug && (boot?.features.reservations_enabled || reservation));
  const booking = activeHere
    ? { mine: true, open: openBooking }
    : elsewhere
      ? { mine: true, open: () => navigate(venuePath(elsewhere, "booking")) }
      : canBookHere
        ? { mine: false, open: openBooking }
        : null;
  const bookingLabel = tr(booking?.mine ? "Моя бронь" : "Забронировать стол");

  // Outside a venue (the catalog) the cart filled at a venue stays in reach until it is empty.
  const kept = slug ? null : readSavedCart();
  const keptVenue = kept ? venues?.find((v) => v.slug === kept.slug) : undefined;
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
          <LanguageSelect />
          {/* Always there once the guest has a reservation, and on venues that take bookings. */}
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
          {order && (
            <button className={s.account} onClick={openOrder} aria-label={tr("Мои заказы")}>
              <ShoppingBag size={19} />
              <span>#{order.order.id}</span>
            </button>
          )}
        </div>
      </div>
    </m.header>
  );
}
