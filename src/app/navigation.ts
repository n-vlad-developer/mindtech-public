import { useSyncExternalStore } from "react";

/**
 * Minimal client-side navigation on the History API.
 *
 * Routes: "/" (catalog), "/:slug/" (venue), "/:slug/cart" | "/:slug/order" | "/:slug/booking"
 * (venue with that panel open). The hosting must serve index.html for every path (README).
 */
export type Panel = "cart" | "order" | "booking";
const PANELS: readonly string[] = ["cart", "order", "booking"];

export interface Route {
  slug: string;
  panel: Panel | null;
  search: string;
  /** Increments on every navigation (push, replace, back/forward), not on silent URL updates. */
  key: number;
  /** The last navigation was browser back/forward (the browser restores the scroll position). */
  pop: boolean;
}

export function parsePath(pathname: string): Pick<Route, "slug" | "panel"> {
  const [first = "", second = ""] = pathname.split("/").filter(Boolean);
  let slug = "";
  try {
    slug = decodeURIComponent(first);
  } catch {
    /* Malformed URL: treat as the catalog. */
  }
  return { slug, panel: slug && PANELS.includes(second) ? (second as Panel) : null };
}

let key = 0;
let pop = false;
let snapshot: Route = read();
const listeners = new Set<() => void>();

function read(): Route {
  return { ...parsePath(window.location.pathname), search: window.location.search, key, pop };
}

function notify(fromHistory = false) {
  key += 1;
  pop = fromHistory;
  snapshot = read();
  listeners.forEach((listener) => listener());
}

window.addEventListener("popstate", () => notify(true));

/** History state marker: the entry was pushed by us to open a panel, so "close" can go back. */
const PANEL_ENTRY = "q1-panel";

export function navigate(url: string, { replace = false, panelEntry = false } = {}) {
  const target = new URL(url, window.location.href);
  if (target.origin !== window.location.origin) {
    window.location.assign(target.href);
    return;
  }
  const state = panelEntry ? { [PANEL_ENTRY]: true } : null;
  const path = target.pathname + target.search + target.hash;
  if (replace) window.history.replaceState(state, "", path);
  else window.history.pushState(state, "", path);
  notify();
}

/** Venue URL with an optional panel. */
export const venuePath = (slug: string, panel?: Panel | null) =>
  `/${encodeURIComponent(slug)}/${panel ? panel : ""}`;

export const openPanel = (slug: string, panel: Panel) =>
  navigate(venuePath(slug, panel), { panelEntry: true });

/** Closes a panel: back in history when we opened it, otherwise replace with the venue URL. */
export function closePanel(slug: string) {
  if ((window.history.state as Record<string, unknown> | null)?.[PANEL_ENTRY])
    window.history.back();
  else navigate(venuePath(slug), { replace: true });
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
  );
}

/**
 * Sends same-origin link clicks through `navigate` instead of reloading the page.
 * Ignores new-tab clicks, downloads, external and in-page (#hash) links.
 */
export function interceptLinks(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return;
  if (link.target && link.target !== "_self") return;
  if (link.hasAttribute("download")) return;
  const href = link.getAttribute("href") || "";
  if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin) return;
  event.preventDefault();
  if (url.pathname + url.search === window.location.pathname + window.location.search) return;
  navigate(url.pathname + url.search + url.hash);
}

/** Replaces the open panel with another one (cart → order after checkout) in the same history entry. */
export function switchPanel(slug: string, panel: Panel) {
  const opened = Boolean((window.history.state as Record<string, unknown> | null)?.[PANEL_ENTRY]);
  navigate(venuePath(slug, panel), { replace: true, panelEntry: opened });
}
