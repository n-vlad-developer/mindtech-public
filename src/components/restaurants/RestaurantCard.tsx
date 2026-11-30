import { cuisineLabel } from "../../utils/cuisine";
import { useOpeningStatus } from "../../hooks/useOpeningStatus";
import { ArrowUpRight, MapPin, ShoppingBag, Star, Tag, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../i18n/context";
import { LOCALES } from "../../i18n/locales";
import type { Restaurant } from "../../types/restaurant";
import s from "./RestaurantCard.module.css";

interface RestaurantCardProps {
  restaurant: Restaurant;
  /** Above-the-fold cards load their cover eagerly. */
  priority?: boolean;
  rank?: number;
}

const COVER_SIZES = "(min-width: 1200px) 380px, (min-width: 768px) 46vw, 100vw";

export function RestaurantCard({ restaurant, priority = false }: RestaurantCardProps) {
  const { t, l, locale } = useI18n();
  const { name, logoUrl, pickupAvailable, isActive, promotion, rating } = restaurant;
  const [failedCover, setFailedCover] = useState<string>();
  const [logoFailed, setLogoFailed] = useState(false);

  const numberLocale = LOCALES.find((item) => item.code === locale)?.numberLocale ?? "ru-RU";
  const subtitle = cuisineLabel(restaurant.cuisine, locale) || l(restaurant.description);
  const hours = useOpeningStatus(restaurant.schedule, restaurant.timezone);
  const address = l(restaurant.address);
  const coverSrc = restaurant.cover?.src ?? restaurant.coverUrl;
  const hasCover = Boolean(coverSrc) && failedCover !== coverSrc;
  const hasLogo = Boolean(logoUrl) && !logoFailed;

  let promoText: string | null = null;
  if (isActive && promotion && promotion.discountPercent > 0) {
    promoText = t.card.promo(promotion.discountPercent, Boolean(promotion.pickupOnly));
    if (promotion.maxAmount) {
      const amount = new Intl.NumberFormat(numberLocale, {
        style: "currency",
        currency: "KZT",
        currencyDisplay: "narrowSymbol",
        maximumFractionDigits: 0,
      }).format(promotion.maxAmount);
      promoText += ` (${t.card.promoMax(amount)})`;
    }
  }

  const ratingScore = rating
    ? new Intl.NumberFormat(numberLocale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(rating.score)
    : null;

  const content = (
    <>
      <div className={s.media}>
        {hasCover ? (
          <picture>
            {restaurant.cover?.avifSrcSet && (
              <source type="image/avif" srcSet={restaurant.cover.avifSrcSet} sizes={COVER_SIZES} />
            )}
            {restaurant.cover?.webpSrcSet && (
              <source type="image/webp" srcSet={restaurant.cover.webpSrcSet} sizes={COVER_SIZES} />
            )}
            <img
              className={s.cover}
              src={coverSrc}
              alt=""
              width={restaurant.cover?.width ?? 800}
              height={restaurant.cover?.height ?? 500}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
              onError={() => setFailedCover(coverSrc)}
            />
          </picture>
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
        {!isActive ? (
          <span className={`${s.badge} ${s.badgeMuted}`}>{t.card.unavailable}</span>
        ) : (
          promoText && (
            <span className={s.badge}>
              <Tag size={13} strokeWidth={2.4} aria-hidden="true" />
              {promoText}
            </span>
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
            <h3 className={s.title}>{name}</h3>
            {subtitle && <p className={s.subtitle}>{subtitle}</p>}
          </div>
          {isActive && (
            <span className={s.go} aria-hidden="true">
              <ArrowUpRight size={18} strokeWidth={2.2} />
            </span>
          )}
        </div>

        <div className={s.meta}>
          {!isActive ? (
            <span className={s.metaMuted}>{t.card.menuUnavailable}</span>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </>
  );

  if (!isActive) {
    return (
      <article className={`${s.card} ${s.inactive}`} aria-disabled="true">
        {content}
      </article>
    );
  }

  return (
    <a className={`${s.card} ${hours.closed ? s.closed : ""}`} href={restaurant.menuUrl}>
      {content}
      <span className="visually-hidden">
        {" "}
        — {t.card.openMenu} {t.card.inQ1}
      </span>
    </a>
  );
}
