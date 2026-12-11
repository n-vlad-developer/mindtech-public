import { useEffect, useState } from "react";
import { appConfig } from "../config/app.config";

/**
 * The venue where this browser has a reservation or a pickup order, so the header can offer
 * it on every page (the catalog and other venues). Kept per API origin (test and live never mix).
 */
export type SavedKind = "booking" | "order";

const storageKey = (kind: SavedKind) => `q1:${kind}-venue:${appConfig.apiBaseUrl}`;
const changed = (kind: SavedKind) => `q1:${kind}-changed`;

export function readSavedVenue(kind: SavedKind): string {
  try {
    return localStorage.getItem(storageKey(kind)) || "";
  } catch {
    return ""; // Optional for browsing.
  }
}

function write(kind: SavedKind, value: string | null) {
  try {
    if (value) localStorage.setItem(storageKey(kind), value);
    else localStorage.removeItem(storageKey(kind));
  } catch {
    return; // Still reachable from the venue page.
  }
  // The storage event only reaches other tabs; this one hears its own event.
  window.dispatchEvent(new Event(changed(kind)));
}

export function saveVenue(kind: SavedKind, slug: string) {
  if (readSavedVenue(kind) !== slug) write(kind, slug);
}

/** Forgets the venue once there is nothing to show there any more. */
export function forgetVenue(kind: SavedKind, slug: string) {
  if (readSavedVenue(kind) === slug) write(kind, null);
}

/**
 * Remembers the venue of a pickup order. An order in progress wins over a finished one
 * elsewhere; a finished order is kept (its status stays viewable) until another one comes.
 */
export function rememberOrder(slug: string, active: boolean) {
  if (active || !readSavedVenue("order")) saveVenue("order", slug);
}

export function useSavedVenue(kind: SavedKind) {
  const [saved, setSaved] = useState(() => readSavedVenue(kind));
  useEffect(() => {
    const sync = () => setSaved(readSavedVenue(kind));
    const fromOtherTab = (event: StorageEvent) => {
      if (event.key === null || event.key === storageKey(kind)) sync();
    };
    window.addEventListener(changed(kind), sync);
    window.addEventListener("storage", fromOtherTab);
    return () => {
      window.removeEventListener(changed(kind), sync);
      window.removeEventListener("storage", fromOtherTab);
    };
  }, [kind]);
  return saved;
}
