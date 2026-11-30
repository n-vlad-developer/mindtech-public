import { Q1_ONE_PATH, Q1_Q_PATH, Q1_TAIL_PATH, Q1_VIEWBOX } from "../../assets/logos/q1-paths";

interface Q1LogoProps {
  className?: string;
  /** Accessible name; pass `null` when the logo is decorative. */
  title?: string | null;
}

/** Original Q1 mark: white "Q", lime tail and "1" (lime = currentColor). */
export function Q1Logo({ className, title = "Q1" }: Q1LogoProps) {
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true };
  return (
    <svg viewBox={Q1_VIEWBOX} xmlns="http://www.w3.org/2000/svg" className={className} {...a11y}>
      <path d={Q1_Q_PATH} fill="#FAFAFA" />
      <path d={Q1_TAIL_PATH} fill="currentColor" />
      <path d={Q1_ONE_PATH} fill="currentColor" />
    </svg>
  );
}
