import { Clock3 } from "lucide-react";
import { useI18n } from "../../../i18n/context";
import { useText } from "../../../i18n/runtime";
import type { Venue } from "../../../types/public-api";
import { wallInput } from "../../../utils/order";
import { TimeSlots } from "../TimeSlots";
import { arrivalDays } from "./arrival";
import s from "../Commerce.module.css";

/** Day rail for the next week plus arrival time (slots, or a plain input without a schedule). */
export function ArrivalPicker({
  schedule,
  zone,
  now,
  value,
  onChange,
}: {
  schedule: Venue["opening_hours"];
  zone: string;
  now: number;
  value: string;
  onChange: (value: string) => void;
}) {
  const tr = useText();
  const { locale } = useI18n();
  const { days, slots } = arrivalDays(schedule, zone, now);
  const daySlots = slots?.[value.slice(0, 10)] ?? [];
  return (
    <>
      <div className={s.dateRail} role="group" aria-label={tr("Дата и время")}>
        {days.map((day) => {
          const closed = slots ? !slots[day].length : false;
          return (
            <button
              type="button"
              key={day}
              aria-pressed={day === value.slice(0, 10)}
              disabled={closed}
              title={closed ? tr("Заведение закрыто в этот день") : undefined}
              onClick={() => {
                const sameTime = day + "T" + (value.slice(11) || "18:00");
                const options = slots?.[day];
                onChange(options && !options.includes(sameTime) ? options[0] : sameTime);
              }}
            >
              <small>
                {new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(
                  new Date(day + "T12:00:00Z"),
                )}
              </small>
              <strong>{day.slice(-2)}</strong>
            </button>
          );
        })}
      </div>
      {slots ? (
        <div className={s.pickupTime}>
          <span className={s.pickupTimeLabel}>
            <Clock3 size={18} /> {tr("Время")}
          </span>
          {daySlots.length ? (
            <TimeSlots
              slots={daySlots}
              value={value}
              onChange={onChange}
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
            value={value}
            min={wallInput(now + 60000, zone)}
            onChange={(e) => onChange(e.target.value)}
          />
          <small>
            {tr("Время по часовому поясу заведения")}: {zone}
          </small>
        </label>
      )}
    </>
  );
}
