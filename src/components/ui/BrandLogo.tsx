import "@fontsource/montserrat/latin-500.css";
import "@fontsource/montserrat/latin-600.css";
import { Q1Logo } from "./Q1Logo";
import s from "./BrandLogo.module.css";

/**
 * Q1 Pickup and Delivery logo (artwork: source-assets/q1-pickup-delivery-logo.png).
 *
 * Horizontal lockup (like the emenu header logo): the original vector Q1 mark on
 * the left, "Pickup and Delivery" and "by Mind Technology" on the right, set in
 * Montserrat as in the artwork. The text is part of the logo and is not translated.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={`${s.logo} ${className ?? ""}`}>
      <Q1Logo className={s.mark} title={null} />
      <span className={s.text} lang="en">
        <span className={s.wordmark}>Pickup and Delivery</span>
        <span className={s.byline}>by Mind Technology</span>
      </span>
    </span>
  );
}
