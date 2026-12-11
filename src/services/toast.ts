import type { TextKey, TextParams } from "../i18n/strings";

/**
 * Short pop-up notifications, as in the Q1 dashboard: "Order accepted", "Reservation cancelled".
 * Call from anywhere: toast("Заказ отменён"), toast.error("Не удалось отменить заказ"),
 * toast.info("Можно оплатить заказ", { text: "…" }). Texts are interface keys, translated
 * when shown, so a notice follows the language switch.
 *
 * Notices travel as a window event, not through a subscriber list in this module: after a
 * hot reload the module is created again and an old subscription would stop receiving them.
 */
/** neutral: something the guest did themselves and that is not a success, e.g. a cancellation. */
export type ToastTone = "success" | "error" | "info" | "neutral";

export interface ToastOptions {
  text?: TextKey;
  /** Values for {placeholders} in the title and the text. */
  params?: TextParams;
  /** A new notice with the same key replaces the shown one (e.g. "added to cart"). */
  key?: string;
  /** Milliseconds on screen; by default it depends on the tone. */
  duration?: number;
  /** Picture in place of the icon, e.g. the dish just added (the icon shows if it fails). */
  image?: string;
  /** One button, e.g. "Cart"; the notice closes after it. */
  action?: { label: TextKey; run: () => void };
}

export interface ToastItem extends ToastOptions {
  id: number;
  tone: ToastTone;
  title: TextKey;
}

const EVENT = "q1:toast";
let next = 1;

function emit(tone: ToastTone, title: TextKey, options: ToastOptions = {}) {
  if (typeof window === "undefined") return 0;
  const item: ToastItem = { ...options, tone, title, id: Date.now() * 100 + (next++ % 100) };
  window.dispatchEvent(new CustomEvent<ToastItem>(EVENT, { detail: item }));
  return item.id;
}

export const toast = Object.assign(
  (title: TextKey, options?: ToastOptions) => emit("success", title, options),
  {
    error: (title: TextKey, options?: ToastOptions) => emit("error", title, options),
    info: (title: TextKey, options?: ToastOptions) => emit("info", title, options),
    neutral: (title: TextKey, options?: ToastOptions) => emit("neutral", title, options),
  },
);

export function subscribeToasts(listener: (item: ToastItem) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<ToastItem>).detail);
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}

/** Dialogs announce opening so the notices can rise above them (both live in the top layer). */
export const DIALOG_OPENED = "q1:dialog-opened";
