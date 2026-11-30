import { venueCover } from "../../utils/venueCover";
import { FloorPlan } from "./FloorPlan";
import { appConfig } from "../../config/app.config";
import { validPhone } from "../../utils/order";
import { useNow } from "../../hooks/useNow";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  MapPin,
  Armchair,
  Minus,
  Plus,
  Clock3,
  X,
  Users,
  Heart,
  ArrowUpRight,
} from "lucide-react";
import type { Availability, Bootstrap, Reservation } from "../../types/public-api";
import { useText } from "../../i18n/runtime";
import { useI18n } from "../../i18n/context";
import { ApiError, mediaUrl, post, publicPath, request } from "../../services/api";
import { createOperation, ensureOwner, readOwner } from "../../services/operations";
import { watchStatus } from "../../services/live";
import { reservationTerminal, wallInput, arrivalRequest } from "../../utils/order";
import { Modal } from "./Modal";
import { ConfirmBox } from "./ConfirmBox";
import { TimeSlots } from "./TimeSlots";
import { daySlots, hasSchedule } from "../../utils/slots";

/** Earliest arrival from now. */
const BOOKING_LEAD_MS = 60 * 60000;
import { Consent, ContactFields } from "./CheckoutFields";
import s from "./Commerce.module.css";
export function BookingPanel({ boot, close }: { boot: Bootstrap; close: () => void }) {
  const tr = useText();
  const [agreed, setAgreed] = useState(false);
  const now = useNow();
  const { locale } = useI18n();
  const slug = boot.venue.slug;
  const zone = boot.venue.timezone;
  const freshOwner = useRef(false);
  const schedule = boot.venue.opening_hours;
  /** Arrival slots per day during opening hours (null when the venue has no schedule). */
  const slotsFor = (day: string, nowMs: number) =>
    daySlots(schedule, day, {
      step: 30,
      beforeClose: 60,
      earliest: wallInput(nowMs + BOOKING_LEAD_MS, zone),
    });
  const initialStart = () => {
    const nowMs = Date.now();
    if (hasSchedule(schedule))
      for (let i = 0; i < 7; i++) {
        const first = slotsFor(wallInput(nowMs + i * 86400000, zone).slice(0, 10), nowMs)[0];
        if (first) return first;
      }
    return wallInput(nowMs + BOOKING_LEAD_MS, zone);
  };
  const [start, setStart] = useState(initialStart);
  const cover = venueCover(boot.venue);
  const [guests, setGuests] = useState(2);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [selection, setSelection] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [restoring, setRestoring] = useState(() => Boolean(readOwner(slug, "reservations")));
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const availabilityAbort = useRef<AbortController | null>(null);
  useEffect(() => {
    const key = readOwner(slug, "reservations");
    if (!key) return;
    return watchStatus(
      async (signal) => {
        try {
          return await request<Reservation>(publicPath(slug, "reservations/current/"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ owner_key: key }),
            signal,
          });
        } catch (e) {
          if (e instanceof ApiError && e.status === 404) return { missing: true } as const;
          throw e;
        }
      },
      (data) => {
        setRestoring(false);
        if (!("missing" in data)) setReservation(data);
      },
      () => {
        setRestoring(false);
        setError("Обновление недоступно. Показано последнее состояние.");
      },
      (d) => "missing" in d || reservationTerminal(d.status),
    );
  }, [slug, attempt]);
  useEffect(() => () => availabilityAbort.current?.abort(), []);
  function times() {
    return arrivalRequest(start, zone);
  }
  async function find() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setSelection("");
    setAvailability(null);
    const ac = new AbortController();
    availabilityAbort.current = ac;
    try {
      const t = times();
      const data = await request<Availability>(
        `${publicPath(slug, "reservations/availability/")}?${new URLSearchParams(t)}`,
        { signal: ac.signal },
      );
      setAvailability(data);
    } catch (e) {
      if (!ac.signal.aborted)
        setError(
          e instanceof Error && e.message === "future"
            ? "Выберите будущее время"
            : "Не удалось обновить данные. Попробуйте ещё раз.",
        );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function invalidate() {
    setAvailability(null);
    setSelection("");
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
        ...times(),
        kind,
        hall_id: Number(hall),
        ...(kind === "table" ? { table_id: Number(table) } : {}),
        guests,
        name: String(data.get("name")).trim(),
        phone: String(data.get("phone")).trim(),
        comment: String(data.get("comment") || ""),
      });
      freshOwner.current = false;
      setReservation(result);
      try {
        localStorage.setItem("q1:booking-venue:" + appConfig.apiBaseUrl, slug);
      } catch {
        /* Status remains accessible from the venue. */
      }
      setAttempt((n) => n + 1);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        invalidate();
        setError("Место уже занято. Выберите другое.");
      } else
        setError(
          e instanceof Error && e.message === "storage"
            ? "Сохранение в браузере недоступно. Разрешите его для оформления."
            : "Не удалось обновить данные. Попробуйте ещё раз.",
        );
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
      setReservation(
        await post(publicPath(slug, "reservations/cancel/"), {
          owner_key: readOwner(slug, "reservations"),
        }),
      );
      setAttempt((n) => n + 1);
    } catch {
      setError("Не удалось обновить данные. Попробуйте ещё раз.");
      setAttempt((n) => n + 1);
    } finally {
      lock.current = false;
      setBusy(false);
      setConfirm(false);
    }
  }
  const statuses: Record<string, string> = {
    pending: "Ожидает подтверждения",
    confirmed: "Подтверждена",
    seated: "Приятного отдыха!",
    completed: "Спасибо, что были у нас!",
    declined: "Бронь не подтверждена",
    cancelled: "Бронь отменена",
  };
  const statusHints: Record<string, string> = {
    pending: "Заведение рассматривает вашу заявку. Здесь появится подтверждение.",
    confirmed: "Вас ждут! Все детали визита — ниже.",
    seated: "Пусть этот вечер подарит приятные впечатления.",
    completed: "Будем рады новой встрече.",
    declined: "Заведение отклонило заявку. Вы можете выбрать другое время и отправить новую.",
    cancelled: "Бронирование отменено. Вы можете запланировать новый визит.",
  };
  const StatusIcon =
    reservation?.status === "declined" || reservation?.status === "cancelled"
      ? X
      : reservation?.status === "pending"
        ? Clock3
        : reservation?.status === "seated" || reservation?.status === "completed"
          ? Heart
          : Check;
  const days = Array.from({ length: 7 }, (_, i) =>
    wallInput(now + i * 86400000, zone).slice(0, 10),
  );
  const daySlotMap = hasSchedule(schedule)
    ? Object.fromEntries(days.map((day) => [day, slotsFor(day, now)]))
    : null;
  const startDaySlots = daySlotMap?.[start.slice(0, 10)] ?? [];
  return (
    <Modal
      title={tr(reservation ? "Моя бронь" : "Забронировать стол")}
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
        {restoring ? (
          <p className={s.notice} role="status">
            {tr("Загружаем бронирование…")}
          </p>
        ) : reservation ? (
          <div className={s.bookingStatus} data-status={reservation.status}>
            <div className={s.bookingReceiptHead}>
              <div>
                <span>
                  {tr("Моя бронь")} #{reservation.id}
                </span>
                <h3>{boot.venue.name}</h3>
              </div>
              {boot.venue.logo && (
                <img
                  src={mediaUrl(boot.venue.logo)}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>
            <div className={s.bookingOutcome} role="status">
              <div className={s.bookingStatusIcon}>
                <StatusIcon size={29} strokeWidth={1.7} />
              </div>
              <h2>{tr(statuses[reservation.status] || "Ожидает подтверждения")}</h2>
              <p>{tr(statusHints[reservation.status] || statusHints.pending)}</p>
            </div>
            <dl className={s.bookingDetails}>
              <div>
                <dt>
                  <CalendarDays size={17} />
                  {tr("Дата")}
                </dt>
                <dd>
                  {new Intl.DateTimeFormat(locale, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: zone,
                  }).format(new Date(reservation.starts_at))}
                </dd>
              </div>
              <div>
                <dt>
                  <Clock3 size={17} />
                  {tr("Время")}
                </dt>
                <dd>
                  {new Intl.DateTimeFormat(locale, {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: zone,
                  }).format(new Date(reservation.starts_at))}
                </dd>
              </div>
              <div>
                <dt>
                  <Armchair size={17} />
                  {tr(reservation.kind === "vip" ? "Весь VIP-зал" : "Стол")}
                </dt>
                <dd>
                  {reservation.kind === "table" && <b>{reservation.table_number} · </b>}
                  {reservation.hall_name}
                </dd>
              </div>
              <div>
                <dt>
                  <Users size={17} />
                  {tr("Гостей")}
                </dt>
                <dd>{reservation.guests}</dd>
              </div>
            </dl>
            {boot.venue.address && (
              <p className={s.bookingAddress}>
                <MapPin size={16} />
                {boot.venue.address}
              </p>
            )}
            {["pending", "confirmed"].includes(reservation.status) &&
              Date.parse(reservation.starts_at) > now &&
              (confirm ? (
                <ConfirmBox
                  title={tr("Отменить бронь?")}
                  confirmLabel={tr("Да, отменить")}
                  busy={busy}
                  onConfirm={cancel}
                  onCancel={() => setConfirm(false)}
                />
              ) : (
                <button className={s.cancelButton} disabled={busy} onClick={cancel}>
                  {tr("Отменить бронь")}
                </button>
              ))}
            {reservationTerminal(reservation.status) && (
              <button
                className={s.primary}
                onClick={() => {
                  freshOwner.current = true;
                  setStart(initialStart());
                  setReservation(null);
                  setAgreed(false);
                  invalidate();
                }}
              >
                {tr(reservation.status === "declined" ? "Выбрать другое время" : "Новая бронь")}{" "}
                <ArrowUpRight size={18} />
              </button>
            )}
          </div>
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
                <div className={s.dateRail} role="group" aria-label={tr("Дата и время")}>
                  {days.map((day) => {
                    const date = new Date(day + "T12:00:00Z");
                    return (
                      <button
                        type="button"
                        key={day}
                        aria-pressed={day === start.slice(0, 10)}
                        disabled={daySlotMap ? !daySlotMap[day].length : false}
                        title={
                          daySlotMap && !daySlotMap[day].length
                            ? tr("Заведение закрыто в этот день")
                            : undefined
                        }
                        onClick={() => {
                          const sameTime = day + "T" + (start.slice(11) || "18:00");
                          const slots = daySlotMap?.[day];
                          setStart(slots && !slots.includes(sameTime) ? slots[0] : sameTime);
                          invalidate();
                        }}
                      >
                        <small>
                          {new Intl.DateTimeFormat(locale, {
                            weekday: "short",
                            timeZone: "UTC",
                          }).format(date)}
                        </small>
                        <strong>{day.slice(-2)}</strong>
                      </button>
                    );
                  })}
                </div>
                {daySlotMap ? (
                  <div className={s.pickupTime}>
                    <span className={s.pickupTimeLabel}>
                      <Clock3 size={18} /> {tr("Время")}
                    </span>
                    {startDaySlots.length ? (
                      <TimeSlots
                        slots={startDaySlots}
                        value={start}
                        onChange={(value) => {
                          setStart(value);
                          invalidate();
                        }}
                        label={tr("Выберите время")}
                      />
                    ) : (
                      <p className={s.muted}>{tr("Заведение закрыто в этот день")}</p>
                    )}
                    <small>
                      {tr("Время по часовому поясу заведения")}: {zone}
                    </small>
                  </div>
                ) : (
                  <label>
                    <span className={s.pickupTimeLabel}>
                      <Clock3 size={18} /> {tr("Дата и время")}
                    </span>
                    <input
                      type="datetime-local"
                      required
                      value={start}
                      min={wallInput(now + 60000, zone)}
                      onChange={(e) => {
                        setStart(e.target.value);
                        invalidate();
                      }}
                    />
                    <small>
                      {tr("Время по часовому поясу заведения")}: {zone}
                    </small>
                  </label>
                )}
                <div className={s.bookingGuestCard}>
                  <label>
                    <span className={s.bookingGuestTitle}>
                      <Users size={20} />
                      {tr("Гостей")}
                    </span>
                    <span className={s.guestStepper}>
                      <button
                        type="button"
                        disabled={guests <= 1}
                        aria-label={"− " + tr("Гостей")}
                        onClick={() => {
                          setGuests(guests - 1);
                          invalidate();
                        }}
                      >
                        <Minus size={16} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={guests}
                        onChange={(e) => {
                          setGuests(Math.max(1, Math.min(100, Math.floor(Number(e.target.value)))));
                          invalidate();
                        }}
                      />
                      <button
                        type="button"
                        disabled={guests >= 100}
                        aria-label={"+ " + tr("Гостей")}
                        onClick={() => {
                          setGuests(guests + 1);
                          invalidate();
                        }}
                      >
                        <Plus size={16} />
                      </button>
                    </span>
                  </label>
                </div>
                <button
                  className={s.primary}
                  type="button"
                  onClick={find}
                  disabled={daySlotMap ? !startDaySlots.includes(start) : false}
                >
                  {tr(busy ? "Ищем свободные столы…" : "Найти свободный стол")}
                </button>
              </fieldset>
            </div>
            {availability && (
              <>
                <div className={s.halls}>
                  {availability.halls.map((h) => (
                    <section key={h.id}>
                      <div className={s.hallHeading}>
                        <div>
                          <span>{tr("Выберите стол")}</span>
                          <h3>{tr(h.name)}</h3>
                        </div>
                        <Armchair size={24} />
                      </div>
                      {h.plan_url && (
                        <FloorPlan key={h.plan_url} url={h.plan_url} hall={tr(h.name)} />
                      )}
                      <div className={s.tableGrid}>
                        {h.is_vip && h.vip_available && (
                          <button
                            disabled={busy}
                            aria-pressed={selection === `vip:${h.id}`}
                            onClick={() => setSelection(`vip:${h.id}`)}
                          >
                            {tr("Весь VIP-зал")}
                          </button>
                        )}
                        {h.tables.map((t) => (
                          <button
                            disabled={
                              busy || !t.available || (t.capacity != null && guests > t.capacity)
                            }
                            key={t.id}
                            aria-pressed={selection === `table:${h.id}:${t.id}`}
                            onClick={() => setSelection(`table:${h.id}:${t.id}`)}
                          >
                            <span className={s.tableIcon}>
                              <Armchair size={25} />
                              {selection === `table:${h.id}:${t.id}` && <Check size={14} />}
                            </span>
                            <strong>
                              {tr("Стол")} {t.number}
                            </strong>
                            <small className={s.tableAvailability}>
                              {tr(
                                !t.available
                                  ? "Занят"
                                  : t.capacity != null && guests > t.capacity
                                    ? "Недостаточно мест"
                                    : selection === `table:${h.id}:${t.id}`
                                      ? "Выбран"
                                      : "Доступен",
                              )}
                            </small>
                            {t.capacity != null && (
                              <small>
                                {tr("Гостей")}: {t.capacity}
                              </small>
                            )}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
                {!availability.halls.length && (
                  <p className={s.empty}>{tr("Свободных мест нет")}</p>
                )}
              </>
            )}
            {selection && (
              <form className={`${s.form} ${s.bookingContact}`} onSubmit={submit}>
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
