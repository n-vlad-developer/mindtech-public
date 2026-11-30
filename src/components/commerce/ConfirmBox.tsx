import { useEffect, useId, useRef } from "react";
import { useText } from "../../i18n/runtime";
import s from "./Commerce.module.css";

/**
 * Inline confirmation for destructive actions inside an open dialog
 * (cancel an order or a reservation, clear the cart).
 * "Back" gets focus first, so Enter never confirms by accident.
 */
export function ConfirmBox({
  title,
  text = "Это действие нельзя отменить.",
  confirmLabel,
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  text?: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const tr = useText();
  const titleId = useId();
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus(), []);
  return (
    <div
      className={s.confirmBox}
      role="group"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <strong id={titleId}>{title}</strong>
      <p>{tr(text)}</p>
      <div>
        <button ref={back} type="button" className={s.secondary} disabled={busy} onClick={onCancel}>
          {tr("Назад")}
        </button>
        <button type="button" className={s.danger} disabled={busy} onClick={onConfirm}>
          {busy ? tr("Отправляем…") : confirmLabel}
        </button>
      </div>
    </div>
  );
}
