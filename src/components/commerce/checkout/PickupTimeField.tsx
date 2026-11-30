import { CalendarDays } from "lucide-react";
import { useNow } from "../../../hooks/useNow";
import { useText } from "../../../i18n/runtime";
import type { Bootstrap } from "../../../types/public-api";
import { wallInput } from "../../../utils/order";
import { TimeSlots } from "../TimeSlots";
import { pickupSlotDays } from "./pickupSlots";
import s from "../Commerce.module.css";

/** Today / tomorrow tabs with 15-minute slots; a plain input when the venue has no schedule. */
export function PickupTimeField({
  boot,
  value,
  onChange,
  day,
  onDayChange,
}: {
  boot: Bootstrap;
  value: string;
  onChange: (value: string) => void;
  day: number;
  onDayChange: (day: number) => void;
}) {
  const tr = useText();
  const now = useNow();
  const zone = boot.pickup.timezone;
  const days = pickupSlotDays(boot, now);
  const label = (
    <span className={s.pickupTimeLabel}>
      <CalendarDays size={18} /> {tr("Время выдачи")}
    </span>
  );
  const hint = (
    <small>
      {tr("Время по часовому поясу заведения")}: {zone}
    </small>
  );

  if (!days)
    return (
      <label>
        {label}
        <input
          required
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min={wallInput(now + 60000, zone)}
        />
        {hint}
      </label>
    );

  return (
    <div className={s.pickupTime}>
      {label}
      <div className={s.dayTabs} role="group" aria-label={tr("Дата")}>
        {days.map((d, index) => (
          <button
            key={d.date}
            type="button"
            aria-pressed={index === day}
            disabled={!d.slots.length}
            onClick={() => {
              onDayChange(index);
              if (!value.startsWith(d.date)) onChange(d.slots[0] ?? "");
            }}
          >
            {tr(index === 0 ? "Сегодня" : "Завтра")}
          </button>
        ))}
      </div>
      {days[day]?.slots.length ? (
        <TimeSlots
          slots={days[day].slots}
          value={value}
          onChange={onChange}
          asap={day === 0}
          label={tr("Выберите время")}
        />
      ) : (
        <p className={s.muted}>{tr("Нет свободного времени")}</p>
      )}
      {hint}
    </div>
  );
}
