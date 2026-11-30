import { Zap } from "lucide-react";
import { useEffect } from "react";
import { useT } from "../../i18n/strings";
import { slotHours } from "../../utils/slots";
import s from "./Commerce.module.css";

/**
 * Time picker for one day: an hour, then the exact time within it, so a long working day is
 * two short rows instead of dozens of chips. Values are venue wall-clock "YYYY-MM-DDTHH:mm".
 */
export function TimeSlots({
  slots,
  value,
  onChange,
  asap = false,
  label,
}: {
  slots: string[];
  value: string;
  onChange: (value: string) => void;
  /** Offer the first slot as "As soon as possible". */
  asap?: boolean;
  label: string;
}) {
  const tr = useT();
  // Pickup today: a chosen time that has just passed (the form stays open) moves to the soonest
  // one left. Bookings keep the guest's choice; the server has the final say there.
  const first = slots[0] ?? "";
  const passed = Boolean(
    asap && first && value && value < first && value.slice(0, 10) === first.slice(0, 10),
  );
  useEffect(() => {
    if (passed) onChange(first);
  }, [passed, first, onChange]);

  if (!slots.length) return null;
  const hours = slotHours(slots);
  const selected = slots.includes(value) ? value : "";
  const current = hours.find((h) => h.hour === selected.slice(11, 13));

  const pickHour = (group: (typeof hours)[number]) => {
    if (group === current) return;
    // Keep the minutes when that time exists in the new hour (18:30 → 19:30).
    const sameMinutes = group.slots.find((slot) => slot.slice(14) === selected.slice(14));
    onChange(selected && sameMinutes ? sameMinutes : group.slots[0]);
  };

  return (
    <div className={s.timePicker}>
      {asap && (
        <button
          type="button"
          className={s.asapSlot}
          aria-pressed={selected === slots[0]}
          onClick={() => onChange(slots[0])}
        >
          <Zap size={16} aria-hidden="true" />
          <span>{tr("Как можно скорее")}</span>
          <strong>{slots[0].slice(11, 16)}</strong>
        </button>
      )}
      {hours.length > 1 && (
        <div className={s.hourGrid} role="group" aria-label={tr("Час")}>
          {hours.map((group) => (
            <button
              key={group.hour}
              type="button"
              aria-pressed={group === current}
              aria-label={`${group.hour}:00`}
              onClick={() => pickHour(group)}
            >
              {group.hour}
            </button>
          ))}
        </div>
      )}
      <div className={s.timeSlots} role="group" aria-label={label}>
        {(current ?? hours[0]).slots.map((slot) => (
          <button
            key={slot}
            type="button"
            aria-pressed={slot === selected}
            onClick={() => onChange(slot)}
          >
            {slot.slice(11, 16)}
          </button>
        ))}
      </div>
    </div>
  );
}
