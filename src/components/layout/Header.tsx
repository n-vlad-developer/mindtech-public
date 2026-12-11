import { appConfig } from "../../config/app.config";
import { API_ENVS, readApiEnv } from "../../config/apiEnv";
import { readOwner } from "../../services/operations";
import { useT } from "../../i18n/strings";
import { useMoney } from "../../i18n/money";
import { m } from "motion/react";
import { ShoppingBag, CalendarDays } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
}
/** Test backend chosen with the hidden footer switch: marked in the sticky header on every page. */
const sandbox = readApiEnv() === "sandbox";
const bookingVenueKey = "q1:booking-venue:" + appConfig.apiBaseUrl;
function readBookingVenue(): string {
  try {
    return localStorage.getItem(bookingVenueKey) || "";
  } catch {
    return ""; // Optional for browsing.
  }
}
export function Header({ ready, query, onQueryChange, searchMode }: HeaderProps) {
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
