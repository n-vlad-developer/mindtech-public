import { appConfig } from "../../config/app.config";
import { readOwner } from "../../services/operations";
import { useText } from "../../i18n/runtime";
import { useMoney } from "../../i18n/commerce";
import { m } from "motion/react";
import { ShoppingBag, CalendarDays } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCommerce } from "../commerce/commerce-context";
import { navigate, venuePath } from "../../app/navigation";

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
    subtotal,
    discount,
    openCart,
    canOrder,
    currency,
    order,
    openOrder,
    openBooking,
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
          <LanguageSelect />
          {/* Only when a reservation exists; booking a new table lives on the venue page. */}
          {(savedBooking || (searchMode === "dishes" && reservationOwner)) && (
            <button
              className={s.account}
              onClick={() => {
                if (savedBooking && savedBooking !== slug)
                  navigate(venuePath(savedBooking, "booking"));
                else openBooking();
              }}
              aria-label={tr("Моя бронь")}
              title={tr("Моя бронь")}
            >
              <CalendarDays size={19} />
              <span className={s.accountLabel}>{tr("Моя бронь")}</span>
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
