import { useText } from "../../i18n/runtime";
import s from "./Commerce.module.css";

/** Time chips for one day; values are venue wall-clock "YYYY-MM-DDTHH:mm". */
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
  /** Label the first slot "As soon as possible". */
  asap?: boolean;
  label: string;
}) {
  const tr = useText();
  if (!slots.length) return null;
  return (
    <div className={s.timeSlots} role="group" aria-label={label}>
      {slots.map((slot, index) => (
        <button
          key={slot}
          type="button"
          aria-pressed={slot === value}
          data-asap={asap && index === 0 ? true : undefined}
          onClick={() => onChange(slot)}
        >
          {asap && index === 0 && <small>{tr("Как можно скорее")}</small>}
          {slot.slice(11, 16)}
        </button>
      ))}
    </div>
  );
}
