import { ApiError, post, publicPath, request } from "./api";
import type { Availability, PickupOrder, Reservation } from "../types/public-api";

/** `current/` answers 404 when the owner key has no order or reservation. */
export const MISSING = { missing: true } as const;
export type Missing = typeof MISSING;

async function current<T>(
  slug: string,
  kind: "pickup" | "reservations",
  key: string,
  signal?: AbortSignal,
) {
  try {
    return await request<T>(publicPath(slug, `${kind}/current/`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ owner_key: key }),
      signal,
    });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return MISSING;
    throw e;
  }
}

/** The guest's latest pickup order at this venue, or MISSING. */
export const getCurrentPickup = (slug: string, key: string, signal?: AbortSignal) =>
  current<PickupOrder>(slug, "pickup", key, signal);

export const cancelPickup = (slug: string, key: string | null, orderId: number) =>
  post<PickupOrder>(publicPath(slug, "pickup/cancel/"), { owner_key: key, order_id: orderId });

/** The guest's latest reservation at this venue, or MISSING. */
export const getCurrentReservation = (slug: string, key: string, signal?: AbortSignal) =>
  current<Reservation>(slug, "reservations", key, signal);

export const getAvailability = (
  slug: string,
  params: { starts_at: string },
  signal?: AbortSignal,
) =>
  request<Availability>(
    `${publicPath(slug, "reservations/availability/")}?${new URLSearchParams(params)}`,
    { signal },
  );

export const cancelReservation = (slug: string, key: string | null) =>
  post<Reservation>(publicPath(slug, "reservations/cancel/"), { owner_key: key });
