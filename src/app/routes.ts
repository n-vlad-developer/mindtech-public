/**
 * Routes: "/" (catalog), "/:slug/" (venue), "/:slug/cart" | "/:slug/order" | "/:slug/booking"
 * (venue with that panel open). Pure functions, no browser globals.
 */
export type Panel = "cart" | "order" | "booking";
const PANELS: readonly string[] = ["cart", "order", "booking"];

export function parsePath(pathname: string): { slug: string; panel: Panel | null } {
  const [first = "", second = ""] = pathname.split("/").filter(Boolean);
  let slug = "";
  try {
    slug = decodeURIComponent(first);
  } catch {
    /* Malformed URL: treat as the catalog. */
  }
  return { slug, panel: slug && PANELS.includes(second) ? (second as Panel) : null };
}

/** Venue URL with an optional panel. */
export const venuePath = (slug: string, panel?: Panel | null) =>
  `/${encodeURIComponent(slug)}/${panel ? panel : ""}`;
