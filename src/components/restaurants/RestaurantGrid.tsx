import type { TextKey } from "../../i18n/strings";
import { m, type Variants } from "motion/react";
import type { Restaurant } from "../../types/restaurant";
import { RestaurantCard } from "./RestaurantCard";
import s from "./RestaurantGrid.module.css";

interface RestaurantGridProps {
  restaurants: Restaurant[];
  /** Entrance animation starts once the splash has left. */
  ready: boolean;
  /** Optional label per venue id, e.g. "Топ" for picks merged into the catalog. */
  badges?: Record<string, TextKey>;
}

/** Cards that may be visible on the first screen (3 columns × 2 rows). */
const ABOVE_THE_FOLD = 6;

const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      // Stagger only the first row(s); later cards reveal on scroll without delay build-up.
      delay: index < ABOVE_THE_FOLD ? 0.12 + index * 0.06 : 0,
    },
  }),
};

export function RestaurantGrid({ restaurants, ready, badges }: RestaurantGridProps) {
  return (
    <ul className={s.grid} data-count={restaurants.length}>
      {restaurants.map((restaurant, index) => (
        <m.li
          key={restaurant.id}
          className={s.cell}
          custom={index}
          variants={item}
          initial="hidden"
          animate={index < ABOVE_THE_FOLD && ready ? "visible" : undefined}
          whileInView={index >= ABOVE_THE_FOLD ? "visible" : undefined}
          viewport={{ once: true, amount: 0.15 }}
        >
          <RestaurantCard
            restaurant={restaurant}
            priority={index < 3}
            highlight={badges?.[restaurant.id]}
          />
        </m.li>
      ))}
    </ul>
  );
}
