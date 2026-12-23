import { useNow } from "../../hooks/useNow";
import { openingStatus } from "../../utils/opening";
import { cuisineLabel } from "../../utils/cuisine";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  UtensilsCrossed,
} from "lucide-react";
import { useT } from "../../i18n/strings";
import { useI18n } from "../../i18n/context";
import type { Restaurant } from "../../types/restaurant";
import s from "./FeaturedVenues.module.css";

export function FeaturedVenues({ venues }: { venues: Restaurant[] }) {
  const now = useNow();
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const tr = useT();
  const { locale } = useI18n();
  const active = Math.min(index, venues.length - 1);
  function show(i: number) {
    const el = rail.current;
    if (!el) return;
    el.scrollTo({
      left: i * el.clientWidth,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  useEffect(() => {
    if (
      venues.length < 2 ||
      paused ||
      hover ||
      focus ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(() => {
      if (!document.hidden) show((active + 1) % venues.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [active, venues.length, paused, hover, focus]);
  if (!venues.length) return null;
  return (
    <section
      className={s.carousel}
      data-snow="cap"
      aria-label={tr("В центре внимания")}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => setFocus(e.currentTarget.contains(e.relatedTarget))}
    >
      <div
        ref={rail}
        className={s.rail}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {venues.map((venue, i) => (
          <a
            key={venue.id}
            className={s.slide}
            data-closed={openingStatus(venue.schedule, venue.timezone, now)?.closed}
            href={venue.menuUrl}
            tabIndex={active === i ? 0 : -1}
          >
            <BannerArtwork src={venue.coverUrl} priority={i === 0} />
            <div className={s.copy}>
              <small>{cuisineLabel(venue.cuisine, locale) || tr("В центре внимания")}</small>
              <strong>{venue.name}</strong>
              <span>
                {tr("Меню")} <ArrowUpRight size={15} />
              </span>
            </div>
          </a>
        ))}
      </div>
      {venues.length > 1 && (
        <div className={s.controls}>
          <button
            onClick={() => setPaused(!paused)}
            aria-label={tr(paused ? "Продолжить показ" : "Приостановить показ")}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button
            onClick={() => show((active - 1 + venues.length) % venues.length)}
            aria-label={tr("Предыдущее заведение")}
          >
            <ChevronLeft size={19} />
          </button>
          <b>
            {active + 1} / {venues.length}
          </b>
          <button
            onClick={() => show((active + 1) % venues.length)}
            aria-label={tr("Следующее заведение")}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      )}
    </section>
  );
}

function BannerArtwork({ src, priority }: { src?: string; priority: boolean }) {
  const [failed, setFailed] = useState<string>();
  return (
    <div className={s.artwork} data-empty={!src || failed === src} aria-hidden="true">
      {src && failed !== src ? (
        <>
          <img
            className={s.photo}
            src={src}
            alt=""
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setFailed(src)}
          />
        </>
      ) : (
        <UtensilsCrossed className={s.fallbackIcon} size={64} strokeWidth={1} />
      )}
    </div>
  );
}
