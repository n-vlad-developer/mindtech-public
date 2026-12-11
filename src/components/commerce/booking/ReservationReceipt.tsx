import {
  Armchair,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Heart,
  MapPin,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useI18n } from "../../../i18n/context";
import { useT, type TextKey } from "../../../i18n/strings";
import { mediaUrl } from "../../../services/api";
import type { Bootstrap, Reservation } from "../../../types/public-api";
import { reservationTerminal } from "../../../utils/order";
import { ConfirmBox } from "../ConfirmBox";
import s from "../Commerce.module.css";

const STATUSES: Record<string, TextKey> = {
  pending: "Ожидает подтверждения",
  confirmed: "Подтверждена",
  seated: "Приятного отдыха!",
  completed: "Спасибо, что были у нас!",
  declined: "Бронь не подтверждена",
  cancelled: "Бронь отменена",
};
const HINTS: Record<string, TextKey> = {
  pending: "Заведение рассматривает вашу заявку. Здесь появится подтверждение.",
  confirmed: "Вас ждут! Все детали визита — ниже.",
  seated: "Пусть этот вечер подарит приятные впечатления.",
  completed: "Будем рады новой встрече.",
  declined: "Заведение отклонило заявку. Вы можете выбрать другое время и отправить новую.",
  cancelled: "Бронирование отменено. Вы можете запланировать новый визит.",
};

function StatusIcon({ status }: { status: string }) {
  const props = { size: 29, strokeWidth: 1.7 };
  if (status === "declined" || status === "cancelled") return <X {...props} />;
  if (status === "pending") return <Clock3 {...props} />;
  if (status === "seated" || status === "completed") return <Heart {...props} />;
  return <Check {...props} />;
}

/** Status of an existing reservation: details, cancel (with confirmation), book again. */
export function ReservationReceipt({
  reservation,
  boot,
  now,
  busy,
  confirming,
  onCancel,
  onKeep,
  onNew,
}: {
  reservation: Reservation;
  boot: Bootstrap;
  now: number;
  busy: boolean;
  /** The cancel confirmation is open. */
  confirming: boolean;
  /** First call asks for confirmation, the second one cancels. */
  onCancel: () => void;
  onKeep: () => void;
  onNew: () => void;
}) {
  const tr = useT();
  const { locale } = useI18n();
  const zone = boot.venue.timezone;
  const startsAt = new Date(reservation.starts_at);
  const cancellable =
    ["pending", "confirmed"].includes(reservation.status) && startsAt.getTime() > now;
  return (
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
          <StatusIcon status={reservation.status} />
        </div>
        <h2>{tr(STATUSES[reservation.status] || "Ожидает подтверждения")}</h2>
        <p>{tr(HINTS[reservation.status] || HINTS.pending)}</p>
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
            }).format(startsAt)}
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
            }).format(startsAt)}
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
      {cancellable &&
        (confirming ? (
          <ConfirmBox
            title={tr("Отменить бронь?")}
            confirmLabel={tr("Да, отменить")}
            busy={busy}
            onConfirm={onCancel}
            onCancel={onKeep}
          />
        ) : (
          <button className={s.cancelButton} disabled={busy} onClick={onCancel}>
            <XCircle size={19} aria-hidden="true" />
            {tr("Отменить бронь")}
          </button>
        ))}
      {reservationTerminal(reservation.status) && (
        <button className={s.primary} onClick={onNew}>
          {tr(reservation.status === "declined" ? "Выбрать другое время" : "Новая бронь")}{" "}
          <ArrowUpRight size={18} />
        </button>
      )}
    </div>
  );
}
