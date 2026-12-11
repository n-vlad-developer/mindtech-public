import type { TextKey } from "../../../i18n/strings";
import { useEffect, useRef, useState } from "react";
import { watchStatus } from "../../../services/live";
import { readOwner } from "../../../services/operations";
import { getCurrentPickup } from "../../../services/orders.service";
import { toast } from "../../../services/toast";
import type { PickupOrder } from "../../../types/public-api";
import { pickupTerminal } from "../../../utils/order";

type Seen = { id: number; status: string; kitchen: boolean; payment: boolean };
const seenOf = (o: PickupOrder): Seen => ({
  id: o.order.id,
  status: o.status,
  kitchen: o.kitchen_confirmed,
  payment: Boolean(o.payment_url),
});

/** Notices for what the venue changed since the last read; the guest's own actions announce themselves. */
function announce(before: Seen, next: PickupOrder) {
  const params = { id: next.order.id };
  if (before.status !== next.status) {
    if (next.status === "accepted")
      return toast("Заказ #{id} принят в работу", {
        params,
        text: "Заведение уже готовит ваш заказ",
      });
    if (next.status === "collected")
      return toast("Заказ #{id} получен", { params, text: "Приятного аппетита!" });
    if (next.status === "cancelled")
      return toast.error("Заказ #{id} отменён заведением", {
        params,
        text: "Свяжитесь с заведением, если остались вопросы.",
      });
  }
  if (!before.kitchen && next.kitchen_confirmed) toast("Кухня подтвердила заказ");
  if (!before.payment && next.payment_url)
    toast.info("Можно оплатить заказ", {
      text: "Откройте «Мои заказы», чтобы перейти к оплате.",
    });
}

/** The guest's current pickup order at this venue, live until it is collected or cancelled. */
export function useCurrentOrder(slug: string) {
  const [order, setOrderState] = useState<PickupOrder | null>(null);
  const [error, setError] = useState<TextKey | "">("");
  const [attempt, setAttempt] = useState(0);
  const seen = useRef<Seen | null>(null);

  /** Shows an order the guest just placed or cancelled (no notice for it). */
  function setOrder(next: PickupOrder | null) {
    seen.current = next ? seenOf(next) : null;
    setOrderState(next);
  }

  useEffect(() => {
    if (!slug) return;
    const key = readOwner(slug, "pickup");
    if (!key) return;
    return watchStatus(
      (signal) => getCurrentPickup(slug, key, signal),
      (data) => {
        setError("");
        if ("missing" in data) return setOrder(null);
        const before = seen.current;
        if (before && before.id === data.order.id) announce(before, data);
        setOrder(data);
      },
      () => setError("Обновление недоступно. Показано последнее состояние."),
      (data) => "missing" in data || pickupTerminal(data.status),
    );
  }, [slug, attempt]);
  return { order, setOrder, error, refresh: () => setAttempt((n) => n + 1) };
}
