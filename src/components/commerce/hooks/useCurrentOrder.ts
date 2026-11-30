import type { TextKey } from "../../../i18n/strings";
import { useEffect, useState } from "react";
import { watchStatus } from "../../../services/live";
import { readOwner } from "../../../services/operations";
import { getCurrentPickup } from "../../../services/orders.service";
import type { PickupOrder } from "../../../types/public-api";
import { pickupTerminal } from "../../../utils/order";

/** The guest's current pickup order at this venue, live until it is collected or cancelled. */
export function useCurrentOrder(slug: string) {
  const [order, setOrder] = useState<PickupOrder | null>(null);
  const [error, setError] = useState<TextKey | "">("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!slug) return;
    const key = readOwner(slug, "pickup");
    if (!key) return;
    return watchStatus(
      (signal) => getCurrentPickup(slug, key, signal),
      (data) => {
        setOrder("missing" in data ? null : data);
        setError("");
      },
      () => setError("Обновление недоступно. Показано последнее состояние."),
      (data) => "missing" in data || pickupTerminal(data.status),
    );
  }, [slug, attempt]);
  return { order, setOrder, error, refresh: () => setAttempt((n) => n + 1) };
}
