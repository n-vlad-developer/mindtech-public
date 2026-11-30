import { cuisineLabel } from "../../utils/cuisine";
import { useOpeningStatus } from "../../hooks/useOpeningStatus";
import { ArrowUpRight, MapPin, ShoppingBag, Star, Tag, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../i18n/context";
import { useT, type TextKey } from "../../i18n/strings";
import { LOCALES } from "../../i18n/locales";
import type { Restaurant } from "../../types/restaurant";
import s from "./RestaurantCard.module.css";

interface RestaurantCardProps {
  restaurant: Restaurant;
  /** Above-the-fold cards load their cover eagerly. */
  priority?: boolean;
  /** Small accent label above the name (Russian source text, translated here). */
  highlight?: TextKey;
}

export function RestaurantCard({ restaurant, priority = false, highlight }: RestaurantCardProps) {
  const { t, l, locale } = useI18n();
  const tr = useT();
  const { name, logoUrl, pickupAvailable, promotion, rating } = restaurant;
  const [failedCover, setFailedCover] = useState<string>();
  const [logoFailed, setLogoFailed] = useState(false);

  const numberLocale = LOCALES.find((item) => item.code === locale)?.numberLocale ?? "ru-RU";
  const subtitle = cuisineLabel(restaurant.cuisine, locale) || l(restaurant.description);
  const hours = useOpeningStatus(restaurant.schedule, restaurant.timezone);
  const address = l(restaurant.address);
  const coverSrc = restaurant.coverUrl;
  const hasCover = Boolean(coverSrc) && failedCover !== coverSrc;
  const hasLogo = Boolean(logoUrl) && !logoFailed;

  const promoText =
    promotion && promotion.discountPercent > 0
      ? t.card.promo(promotion.discountPercent, Boolean(promotion.pickupOnly))
      : null;

  const ratingScore = rating
    ? new Intl.NumberFormat(numberLocale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(rating.score)
    : null;

  return (
    <a className={`${s.card} ${hours.closed ? s.closed : ""}`} href={restaurant.menuUrl}>
      <div className={s.media}>
        {hasCover ? (
          <img
            className={s.cover}
            src={coverSrc}
            alt=""
            width={800}
            height={500}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setFailedCover(coverSrc)}
          />
        ) : (
          <div className={s.fallback} aria-hidden="true">
            {hasLogo ? (
              <img className={s.fallbackLogo} src={logoUrl} alt="" width={72} height={72} />
            ) : (
              <UtensilsCrossed className={s.fallbackIcon} size={40} strokeWidth={1.4} />
            )}
          </div>
        )}

        {hours.label && (
          <span className={s.hours} data-closed={hours.closed}>
            {hours.label}
          </span>
        )}
        {promoText ? (
          <span className={s.badge}>
            <Tag size={13} strokeWidth={2.4} aria-hidden="true" />
            {promoText}
          </span>
        ) : (
          !pickupAvailable && (
            <span className={`${s.badge} ${s.badgeQuiet}`}>{tr("Только меню")}</span>
          )
        )}
      </div>

      <div className={s.body}>
        <div className={s.main}>
          {hasLogo && (
            <img
              className={s.logo}
              src={logoUrl}
              alt=""
              width={44}
              height={44}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              onError={() => setLogoFailed(true)}
            />
          )}
          <div className={s.heading}>
            {highlight && <span className={s.highlight}>{tr(highlight)}</span>}
            <h3 className={s.title}>{name}</h3>
            {subtitle && <p className={s.subtitle}>{subtitle}</p>}
          </div>
          <span className={s.go} aria-hidden="true">
            <ArrowUpRight size={18} strokeWidth={2.2} />
          </span>
        </div>

        <div className={s.meta}>
          {pickupAvailable && (
            <span className={s.metaItem}>
              <ShoppingBag
                size={14}
                strokeWidth={2.2}
                className={s.metaAccent}
                aria-hidden="true"
              />
              {t.card.pickup}
            </span>
          )}
          {rating && ratingScore ? (
            <span className={s.metaItem}>
              <Star size={14} className={s.star} aria-hidden="true" />
              <span className={s.score}>{ratingScore}</span>
            </span>
          ) : null}
          {address && (
            <span className={`${s.metaItem} ${s.address}`}>
              <MapPin size={14} aria-hidden="true" />
              <span className="visually-hidden">{t.card.address}: </span>
              <span className={s.addressText}>{address}</span>
            </span>
          )}
        </div>
      </div>
      <span className="visually-hidden">
        {" "}
        — {t.card.openMenu} {t.card.inQ1}
      </span>
    </a>
  );
}
