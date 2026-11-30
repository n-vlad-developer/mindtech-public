import { useId } from "react";
import { Q1_ONE_PATH, Q1_Q_PATH, Q1_TAIL_PATH, Q1_VIEWBOX } from "../../assets/logos/q1-paths";
import { useI18n } from "../../i18n/context";
import s from "./Q1Loader.module.css";

interface Q1LoaderProps {
  /** Fades the overlay out (0.3 s, Q1 easing). */
  leaving?: boolean;
  /** Animations stay paused until fonts are ready, as in the original. */
  playing?: boolean;
}

/**
 * Q1 brand loader.
 *
 * Ported from the original `Q1SplashLoader` (Q1 dashboard, identical to the
 * splash on guest.mindtech.kz): same logo geometry, colours, assembly order,
 * durations, easing, shine and tagline. Only the wrapper was adapted to Vite.
 */
export function Q1Loader({ leaving = false, playing = true }: Q1LoaderProps) {
  const { t } = useI18n();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const limeId = `q1-lime-${uid}`;
  const shineId = `q1-shine-${uid}`;
  const clipId = `q1-clip-${uid}`;

  return (
    <div
      data-q1-splash="true"
      data-playing={playing}
      data-leaving={leaving}
      role="status"
      aria-label={t.loader.loading}
      aria-live="polite"
      className={s.overlay}
    >
      <div className={s.glow} aria-hidden="true" />
      <div className={s.content} aria-hidden="true">
        <svg
          width="710"
          height="459"
          viewBox={Q1_VIEWBOX}
          xmlns="http://www.w3.org/2000/svg"
          className={s.logo}
        >
          <defs>
            <linearGradient id={limeId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--q1-accent)" />
              <stop offset="100%" stopColor="var(--q1-accent)" />
            </linearGradient>
            <linearGradient id={shineId}>
              <stop offset="0%" stopColor="white" stopOpacity="0" />
              <stop offset="45%" stopColor="white" stopOpacity="0" />
              <stop offset="52%" stopColor="white" stopOpacity="0.28" />
              <stop offset="62%" stopColor="white" stopOpacity="0" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <clipPath id={clipId}>
              <path d={Q1_Q_PATH} />
              <path d={Q1_TAIL_PATH} />
              <path d={Q1_ONE_PATH} />
            </clipPath>
          </defs>
          <g className={s.q}>
            <path d={Q1_Q_PATH} fill="#FAFAFA" />
          </g>
          <g className={s.tail}>
            <path d={Q1_TAIL_PATH} fill={`url(#${limeId})`} />
          </g>
          <g className={s.one}>
            <path d={Q1_ONE_PATH} fill={`url(#${limeId})`} />
          </g>
          <g clipPath={`url(#${clipId})`}>
            <g className={s.shine}>
              <g transform="skewX(-18)">
                <rect x="-360" y="40" width="340" height="480" fill={`url(#${shineId})`} />
              </g>
            </g>
          </g>
        </svg>
        <div className={s.tagline}>
          {t.loader.lines.map((line) => (
            <span className={s.line} key={line}>
              {line}
            </span>
          ))}
        </div>
        <div className={s.indicator} />
      </div>
    </div>
  );
}
