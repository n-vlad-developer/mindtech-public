import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNow } from "../../../hooks/useNow";
import { useT, type TextKey } from "../../../i18n/strings";
import { ApiError } from "../../../services/api";
import { createOperation, ensureOwner, readOwner } from "../../../services/operations";
import { cancelReservation, getAvailability } from "../../../services/orders.service";
import { toast } from "../../../services/toast";
import type { Availability, Bootstrap, Reservation } from "../../../types/public-api";
import { arrivalRequest, validPhone } from "../../../utils/order";
import { venueCover } from "../../../utils/venueCover";
import { Consent, ContactFields } from "../CheckoutFields";
import { Modal } from "../Modal";
import { ArrivalPicker } from "./ArrivalPicker";
import { arrivalDays, firstArrival } from "./arrival";
import { GuestsField } from "./GuestsField";
import type { useCurrentReservation } from "../hooks/useCurrentReservation";
import { ReservationReceipt } from "./ReservationReceipt";
import { TablePicker } from "./TablePicker";
import s from "../Commerce.module.css";

const FAILED: TextKey = "Не удалось обновить данные. Попробуйте ещё раз.";

/** Scrolls the dialog just enough to show the block's top (no jump when it is already visible). */
function revealBelow(element: HTMLElement | null) {
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
}

export function BookingPanel({
  boot,
  booking,
  close,
}: {
  boot: Bootstrap;
  /** The reservation lives in the venue provider, so it stays live with the dialog closed. */
  booking: ReturnType<typeof useCurrentReservation>;
  close: () => void;
}) {
  const tr = useT();
  const now = useNow();
  const slug = boot.venue.slug;
  const zone = boot.venue.timezone;
  const schedule = boot.venue.opening_hours;
  const cover = venueCover(boot.venue);

  const [start, setStart] = useState(() => firstArrival(schedule, zone));
  const [guests, setGuests] = useState(2);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [selection, setSelection] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [failure, setError] = useState<TextKey | "">("");
  const error = failure || booking.error;
  const { reservation, restoring } = booking;
  /** "Book again" shows the form even though the finished reservation is still current. */
  const [fresh, setFresh] = useState(false);
  const shown = fresh ? null : reservation;
  const [confirm, setConfirm] = useState(false);
  /** After a finished reservation the next one gets a new owner key. */
  const freshOwner = useRef(false);
  const availabilityAbort = useRef<AbortController | null>(null);
  // Found tables and then the contact form appear below the button, often past the bottom of
  // the dialog: bring each into view so the search never looks like it did nothing.
  const tablesRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (availability) revealBelow(tablesRef.current);
  }, [availability]);
  const hasSelection = Boolean(selection);
  useEffect(() => {
    if (hasSelection) revealBelow(contactRef.current);
  }, [hasSelection]);

  const { slots } = arrivalDays(schedule, zone, now);
  const bookable = (time: string) => !slots || (slots[time.slice(0, 10)] ?? []).includes(time);
  // While the form stays open the chosen time can get too close (bookings start an hour ahead):
  // until tables are found it moves to the nearest time left instead of silently blocking search.
  const arrival =
    bookable(start) || availability
      ? start
      : ((slots?.[start.slice(0, 10)] ?? []).find((time) => time > start) ??
        firstArrival(schedule, zone, now));
  const canSearch = bookable(arrival);

  useEffect(() => () => availabilityAbort.current?.abort(), []);

  /** Any change of time or guests makes the found tables stale. */
  function invalidate() {
    setAvailability(null);
    setSelection("");
  }

  async function find() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    invalidate();
    // Tables are found for the time shown; keep it so the booking uses the same time.
    setStart(arrival);
    const ac = new AbortController();
    availabilityAbort.current = ac;
    try {
      setAvailability(await getAvailability(slug, arrivalRequest(arrival, zone), ac.signal));
    } catch (e) {
      if (!ac.signal.aborted)
        setError(e instanceof Error && e.message === "future" ? "Выберите будущее время" : FAILED);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || !selection || !agreed) return;
    const data = new FormData(e.currentTarget);
    if (!validPhone(String(data.get("phone")))) {
      setError("Проверьте номер телефона");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const [kind, hall, table] = selection.split(":");
      const owner = ensureOwner(slug, "reservations", freshOwner.current);
      freshOwner.current = false;
      const result = await createOperation<Reservation>(slug, "reservations", owner, {
        ...arrivalRequest(start, zone),
        kind,
        hall_id: Number(hall),
        ...(kind === "table" ? { table_id: Number(table) } : {}),
        guests,
        name: String(data.get("name")).trim(),
        phone: String(data.get("phone")).trim(),
        comment: String(data.get("comment") || ""),
      });
      setFresh(false);
      booking.update(result);
      booking.refresh();
      if (result.status === "confirmed")
        toast("Бронь подтверждена", { text: "Все детали — в разделе «Моя бронь»." });
      else toast("Бронь отправлена", { text: "Заведение подтвердит бронь" });
    } catch (e) {
      const reason: TextKey =
        e instanceof ApiError && e.status === 409
          ? "Место уже занято. Выберите другое."
          : e instanceof Error && e.message === "storage"
            ? "Сохранение в браузере недоступно. Разрешите его для оформления."
            : FAILED;
      if (reason === "Место уже занято. Выберите другое.") invalidate();
      setError(reason);
      // The inline notice sits at the top of the dialog, out of sight of the submit button.
      toast.error(reason);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function cancel() {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      booking.update(await cancelReservation(slug, readOwner(slug, "reservations")));
      toast.neutral("Бронь отменена", { text: "Можно забронировать стол снова в любое время." });
    } catch {
      setError(FAILED);
      toast.error("Не удалось отменить бронь", {
        text: "Проверьте подключение к интернету и попробуйте ещё раз.",
      });
    } finally {
      booking.refresh();
      lock.current = false;
      setBusy(false);
      setConfirm(false);
    }
  }

  function bookAgain() {
    freshOwner.current = true;
    setStart(firstArrival(schedule, zone));
    setFresh(true);
    setError("");
    setAgreed(false);
    invalidate();
  }

  return (
    <Modal
      title={tr(shown ? "Моя бронь" : "Забронировать стол")}
      onClose={() => {
        if (!busy) close();
      }}
    >
      <div className={s.cartContent}>
        {error && (
          <p className={s.notice} role="alert">
            {tr(error)}
          </p>
        )}
        {restoring && !fresh ? (
          <p className={s.notice} role="status">
            {tr("Загружаем бронирование…")}
          </p>
        ) : shown ? (
          <ReservationReceipt
            reservation={shown}
            boot={boot}
            now={now}
            busy={busy}
            confirming={confirm}
            onCancel={cancel}
            onKeep={() => setConfirm(false)}
            onNew={bookAgain}
          />
        ) : (
          <>
            <div
              className={s.bookingHero}
              style={
                cover
                  ? {
                      backgroundImage:
                        "linear-gradient(90deg,#101509f2,#10150980),url(" +
                        JSON.stringify(cover) +
                        ")",
                    }
                  : undefined
              }
            >
              <CalendarDays size={26} />
              <div>
                <h3>{boot.venue.name}</h3>
                <p>{boot.venue.address}</p>
              </div>
            </div>
            <div className={s.form}>
              <fieldset disabled={busy}>
                <ArrivalPicker
                  schedule={schedule}
                  zone={zone}
                  now={now}
                  value={arrival}
                  onChange={(value) => {
                    setStart(value);
                    invalidate();
                  }}
                />
                <GuestsField
                  value={guests}
                  onChange={(value) => {
                    setGuests(value);
                    invalidate();
                  }}
                />
                <button className={s.primary} type="button" onClick={find} disabled={!canSearch}>
                  {tr(busy ? "Ищем свободные столы…" : "Найти свободный стол")}
                </button>
              </fieldset>
            </div>
            {availability && (
              <div ref={tablesRef}>
                <TablePicker
                  availability={availability}
                  guests={guests}
                  selection={selection}
                  busy={busy}
                  onSelect={setSelection}
                />
              </div>
            )}
            {selection && (
              <form ref={contactRef} className={`${s.form} ${s.bookingContact}`} onSubmit={submit}>
                <div className={s.contactHeading}>
                  <h3>{tr("Детали бронирования")}</h3>
                  <p>{tr("Оставьте контакты для связи с заведением")}</p>
                </div>
                <fieldset disabled={busy}>
                  <div className={s.contactGrid}>
                    <ContactFields />
                  </div>
                  <label>
                    {tr("Пожелания к визиту")}
                    <textarea name="comment" maxLength={500} />
                  </label>
                  <Consent checked={agreed} onChange={setAgreed} />
                  <button className={s.primary} type="submit" disabled={!agreed || busy}>
                    {tr(busy ? "Отправляем…" : "Подтвердить бронь")}
                  </button>
                </fieldset>
              </form>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
