import { forgetVenue, rememberOrder } from "../../../hooks/useSavedVenue";
import type { TextKey } from "../../../i18n/strings";
import { useEffect, useRef, useState } from "react";
import { watchStatus } from "../../../services/live";
import { readOwner } from "../../../services/operations";
import { getCurrentPickup } from "../../../services/orders.service";
import { toast } from "../../../services/toast";
import type { PickupOrder } from "../../../types/public-api";
import { pickupTerminal } from "../../../utils/order";
import { bankName, orderPayment, paymentLink } from "../../../utils/payment";

type Seen = { id: number; status: string; kitchen: boolean; payment: boolean; invoice: boolean };
const seenOf = (o: PickupOrder): Seen => ({
  id: o.order.id,
  status: o.status,
  kitchen: o.kitchen_confirmed,
  payment: Boolean(paymentLink(o)),
  invoice: o.payment_ready === true,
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
  if (!before.payment && paymentLink(next) && !pickupTerminal(next.status))
    toast.info("Можно оплатить заказ", {
      text: "Откройте «Мои заказы», чтобы перейти к оплате.",
    });
  // A remote invoice has no link: the venue marks it issued, the guest pays in the bank app.
  const { remote, bank } = orderPayment(next);
  if (remote && !before.invoice && next.payment_ready === true && !pickupTerminal(next.status))
    toast.info("Счёт выставлен в {bank}", {
      params: { bank: bankName(bank) },
      text: "Откройте приложение {bank} и оплатите заказ.",
      duration: 9000,
    });
}

/**
 * The guest's latest pickup order at a venue, live until it is collected or cancelled. Runs
 * for the open venue and, from the provider, for the venue of an order placed elsewhere.
 */
export function useCurrentOrder(slug: string) {
  // Tagged with its venue: when the watched venue changes, the old order is not shown for it.
  const [state, setState] = useState<{ slug: string; order: PickupOrder | null }>({
    slug,
    order: null,
  });
  const order = state.slug === slug ? state.order : null;
  const [error, setError] = useState<TextKey | "">("");
  const [attempt, setAttempt] = useState(0);
  const seen = useRef<Seen | null>(null);

  /** Shows an order the guest just placed or cancelled (no notice for it). */
  function setOrder(next: PickupOrder | null) {
    seen.current = next ? seenOf(next) : null;
    setState({ slug, order: next });
    if (!slug) return;
    if (next) rememberOrder(slug, !pickupTerminal(next.status));
    else forgetVenue("order", slug);
  }

  useEffect(() => {
    if (!slug) return;
    const key = readOwner(slug, "pickup");
    if (!key) return forgetVenue("order", slug);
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
    // setOrder() only touches state and storage for this slug.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, attempt]);
  return { slug, order, setOrder, error, refresh: () => setAttempt((n) => n + 1) };
}
