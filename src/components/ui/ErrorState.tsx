import { RotateCw, WifiOff } from "lucide-react";
import { useT } from "../../i18n/strings";
import { StatusMessage } from "./StatusMessage";
import s from "./StatusMessage.module.css";

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const tr = useT();
  return (
    <StatusMessage
      tone="danger"
      role="alert"
      icon={<WifiOff size={22} strokeWidth={1.9} />}
      title={tr("Не удалось загрузить заведения")}
      text={tr("Проверьте подключение к интернету и попробуйте ещё раз.")}
      action={
        onRetry && (
          <button type="button" className={s.button} onClick={onRetry}>
            <RotateCw size={16} strokeWidth={2.2} aria-hidden="true" />
            {tr("Повторить")}
          </button>
        )
      }
    />
  );
}
