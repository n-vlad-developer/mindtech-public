import { lazy, Suspense, type ComponentType } from "react";
import { useNow } from "../hooks/useNow";
import { isFestive } from "./season";
import s from "./Festive.module.css";

/** Decoration only: if its chunk does not load, the site simply stays without it. */
const FestiveTheme = lazy<ComponentType>(() =>
  import("./FestiveTheme")
    .then((m) => ({ default: m.FestiveTheme }))
    .catch(() => ({ default: () => null })),
);

/**
 * New Year theme: snow, a garland with breakable bulbs and Clodik the little cook who mends
 * them. The strip keeps its height from the first paint, so the page does not jump when the
 * theme arrives, and the bulbs never cover anything the guest needs to tap.
 */
export function Festive() {
  const now = useNow();
  if (!isFestive(now)) return null;
  return (
    <div className={s.strip} aria-hidden="true">
      <Suspense fallback={null}>
        <FestiveTheme />
      </Suspense>
    </div>
  );
}
