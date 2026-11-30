import { lazy } from "react";

/**
 * Venue dialogs are loaded on demand, so the catalog does not download the cart, checkout,
 * booking and review code. `preloadVenueDialogs` fetches them in idle time on a venue page,
 * so opening a dialog is still instant.
 */
const loaders = {
  item: () => import("./ItemPanel"),
  cart: () => import("./cart/CartPanel"),
  order: () => import("./OrderPanel"),
  booking: () => import("./booking/BookingPanel"),
  review: () => import("./ReviewPanel"),
};

export const LazyItemPanel = lazy(() => loaders.item().then((m) => ({ default: m.ItemPanel })));
export const LazyCartPanel = lazy(() => loaders.cart().then((m) => ({ default: m.CartPanel })));
export const LazyOrderPanel = lazy(() => loaders.order().then((m) => ({ default: m.OrderPanel })));
export const LazyBookingPanel = lazy(() =>
  loaders.booking().then((m) => ({ default: m.BookingPanel })),
);
export const LazyReviewPanel = lazy(() =>
  loaders.review().then((m) => ({ default: m.ReviewPanel })),
);

/** Runs `task` when the browser is idle (or soon, where requestIdleCallback is missing). */
export function whenIdle(task: () => void) {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(task, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const timer = setTimeout(task, 1500);
  return () => clearTimeout(timer);
}

export function preloadVenueDialogs() {
  for (const load of Object.values(loaders)) void load().catch(() => undefined);
}
