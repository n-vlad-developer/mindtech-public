import { appConfig } from "../../config/app.config";
import { readOwner } from "../../services/operations";
import { useText } from "../../i18n/runtime";
import { useMoney } from "../../i18n/commerce";
import { m } from "motion/react";
import { ShoppingBag, UserRound, CalendarDays } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCommerce } from "../commerce/commerce-context";

import { useI18n } from "../../i18n/context";
import { LanguageSelect } from "../ui/LanguageSelect";
import { BrandLogo } from "../ui/BrandLogo";
import { SearchField } from "../ui/SearchField";
import s from "./Header.module.css";
interface HeaderProps {
  ready: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  searchMode: "venues" | "dishes";
}
const bookingVenueKey = "q1:booking-venue:" + appConfig.apiBaseUrl;
function readBookingVenue(): string {
  try {
    return localStorage.getItem(bookingVenueKey) || "";
  } catch {
    return ""; // Optional for browsing.
  }
}
export function Header({ ready, query, onQueryChange, searchMode }: HeaderProps) {
  const tr = useText();
  const money = useMoney();
  const { t } = useI18n();
  const {
    count,
    total,
    openCart,
    openAuth,
    user,
    canOrder,
    currency,
    order,
    openOrder,
    openBooking,
    boot,
    slug,
  } = useCommerce();
  const [savedBooking, setSavedBooking] = useState(readBookingVenue);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === null || event.key === bookingVenueKey) setSavedBooking(readBookingVenue());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const reservationOwner = useMemo(() => readOwner(slug, "reservations"), [slug]);
  return (
    <m.header
      className={s.header}
      initial={{ opacity: 0, y: -8 }}
      animate={ready ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={s.inner}>
        <a className={s.brand} href="/" aria-label={t.homeLabel}>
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
              aria-label={`${tr("Корзина")}: ${count}, ${money(total, currency)}`}
            >
              <ShoppingBag size={18} />
              <span>{money(total, currency)}</span>
              <b>{count}</b>
            </button>
          )}
          <LanguageSelect />
          {(savedBooking || boot?.features.reservations_enabled || reservationOwner) && (
            <button
              className={s.account}
              onClick={() => {
                if (savedBooking && savedBooking !== slug)
                  window.location.assign("/" + encodeURIComponent(savedBooking) + "/booking/");
                else openBooking();
              }}
              aria-label={tr("Моя бронь")}
              title={tr("Моя бронь")}
            >
              <CalendarDays size={19} />
            </button>
          )}
          {order && (
            <button className={s.account} onClick={openOrder} aria-label={tr("Мои заказы")}>
              <ShoppingBag size={19} />
              <span>#{order.order.id}</span>
            </button>
          )}
          <button
            className={s.account}
            onClick={openAuth}
            aria-label={user ? tr("Вы вошли — открыть") : tr("Вход и регистрация")}
          >
            <UserRound size={19} />
          </button>
        </div>
      </div>
    </m.header>
  );
}
