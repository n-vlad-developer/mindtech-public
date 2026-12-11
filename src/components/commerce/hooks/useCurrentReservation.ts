import { useEffect, useRef, useState } from "react";
import { forgetVenue, saveVenue } from "../../../hooks/useSavedVenue";
import type { TextKey } from "../../../i18n/strings";
import { watchStatus } from "../../../services/live";
import { readOwner } from "../../../services/operations";
import { getCurrentReservation } from "../../../services/orders.service";
import { toast } from "../../../services/toast";
import type { Reservation } from "../../../types/public-api";
import { reservationTerminal } from "../../../utils/order";

/** A notice when the venue changes the reservation; the guest's own actions announce themselves. */
function announce(next: Reservation) {
  switch (next.status) {
    case "confirmed":
      return toast("Бронь подтверждена", { text: "Все детали — в разделе «Моя бронь»." });
    case "declined":
      return toast.error("Бронь не подтверждена", {
        text: "Заведение отклонило заявку. Вы можете выбрать другое время и отправить новую.",
      });
    case "cancelled":
      return toast.error("Бронь отменена заведением", {
        text: "Свяжитесь с заведением, если остались вопросы.",
      });
    case "seated":
      return toast.info("Приятного отдыха!");
    case "completed":
      return toast("Спасибо, что были у нас!", { text: "Будем рады новой встрече." });
  }
}

/**
 * The guest's reservation at this venue, live while the venue page is open (not only while
 * the booking dialog is): the header button and status notices depend on it.
 */
export function useCurrentReservation(slug: string) {
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [restoring, setRestoring] = useState(() =>
    Boolean(slug && readOwner(slug, "reservations")),
  );
  const [error, setError] = useState<TextKey | "">("");
  const [attempt, setAttempt] = useState(0);
  /** Last state seen, to tell the venue's changes from the first load. */
  const seen = useRef<{ id: number; status: string } | null>(null);

  function update(next: Reservation | null) {
    seen.current = next ? { id: next.id, status: next.status } : null;
    setReservation(next);
    if (!slug) return;
    if (next && !reservationTerminal(next.status)) saveVenue("booking", slug);
    else forgetVenue("booking", slug);
  }

  useEffect(() => {
    if (!slug) return;
    const key = readOwner(slug, "reservations");
    // Without a key nothing was restored (the initial state already says so).
    if (!key) return forgetVenue("booking", slug);
    return watchStatus(
      (signal) => getCurrentReservation(slug, key, signal),
      (data) => {
        setRestoring(false);
        setError("");
        if ("missing" in data) return update(null);
        const before = seen.current;
        if (before && before.id === data.id && before.status !== data.status) announce(data);
        update(data);
      },
      () => {
        setRestoring(false);
        setError("Обновление недоступно. Показано последнее состояние.");
      },
      (data) => "missing" in data || reservationTerminal(data.status),
    );
    // update() only touches state and storage for this slug.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, attempt]);

  return {
    reservation,
    restoring,
    error,
    /** Shows a reservation the guest just made or cancelled (no notice for it). */
    update,
    /** Starts watching again, e.g. under a new owner key. */
    refresh: () => setAttempt((n) => n + 1),
  };
}
