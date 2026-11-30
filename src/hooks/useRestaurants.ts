import { useCallback, useEffect, useState } from "react";
import { getCatalog } from "../services/restaurants.service";
import { watchStatus } from "../services/live";
import type { Restaurant } from "../types/restaurant";
export type RestaurantsState =
  | { status: "loading" }
  | { status: "success"; restaurants: Restaurant[] }
  | { status: "error"; error: Error };
export function useRestaurants() {
  const [state, setState] = useState<RestaurantsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(
    () =>
      watchStatus(
        getCatalog,
        (data) => setState({ status: "success", restaurants: data.restaurants }),
        () =>
          setState((previous) =>
            previous.status === "success"
              ? previous
              : { status: "error", error: new Error("Catalog unavailable") },
          ),
        undefined,
        // With a live WebSocket the catalog is re-read on its "changed" events; the long
        // period is only a safety net. Without it, poll every minute as before.
        10 * 60000,
        undefined,
        60000,
      ),
    [attempt],
  );
  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);
  return { state, retry };
}
