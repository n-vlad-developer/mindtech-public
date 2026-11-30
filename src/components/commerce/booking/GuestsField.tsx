import { Minus, Plus, Users } from "lucide-react";
import { useText } from "../../../i18n/runtime";
import s from "../Commerce.module.css";

const MAX_GUESTS = 100;

export function GuestsField({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const tr = useText();
  return (
    <div className={s.bookingGuestCard}>
      <label>
        <span className={s.bookingGuestTitle}>
          <Users size={20} />
          {tr("Гостей")}
        </span>
        <span className={s.guestStepper}>
          <button
            type="button"
            disabled={value <= 1}
            aria-label={"− " + tr("Гостей")}
            onClick={() => onChange(value - 1)}
          >
            <Minus size={16} />
          </button>
          <input
            type="number"
            min={1}
            max={MAX_GUESTS}
            value={value}
            onChange={(e) =>
              onChange(Math.max(1, Math.min(MAX_GUESTS, Math.floor(Number(e.target.value)))))
            }
          />
          <button
            type="button"
            disabled={value >= MAX_GUESTS}
            aria-label={"+ " + tr("Гостей")}
            onClick={() => onChange(value + 1)}
          >
            <Plus size={16} />
          </button>
        </span>
      </label>
    </div>
  );
}
