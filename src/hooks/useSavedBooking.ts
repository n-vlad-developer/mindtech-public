import { useEffect, useState } from "react";
import { appConfig } from "../config/app.config";

/**
 * The venue where this browser has an active reservation, so the header can offer
 * "My reservation" on every page. Kept per API origin (test and live never mix).
 */
const storageKey = () => "q1:booking-venue:" + appConfig.apiBaseUrl;
const CHANGED = "q1:booking-changed";

export function readSavedBooking(): string {
  try {
    return localStorage.getItem(storageKey()) || "";
  } catch {
    return ""; // Optional for browsing.
  }
}

function write(value: string | null) {
  try {
    if (value) localStorage.setItem(storageKey(), value);
    else localStorage.removeItem(storageKey());
  } catch {
    return; // The reservation stays reachable from the venue page.
  }
  // The storage event only reaches other tabs; this one hears its own event.
  window.dispatchEvent(new Event(CHANGED));
}

export function saveBooking(slug: string) {
  if (readSavedBooking() !== slug) write(slug);
}

/** Forgets the venue once its reservation is over (finished, declined, cancelled or gone). */
export function forgetBooking(slug: string) {
  if (readSavedBooking() === slug) write(null);
}

export function useSavedBooking() {
  const [saved, setSaved] = useState(readSavedBooking);
  useEffect(() => {
    const sync = () => setSaved(readSavedBooking());
    const fromOtherTab = (event: StorageEvent) => {
      if (event.key === null || event.key === storageKey()) sync();
    };
    window.addEventListener(CHANGED, sync);
    window.addEventListener("storage", fromOtherTab);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener("storage", fromOtherTab);
    };
  }, []);
  return saved;
}
