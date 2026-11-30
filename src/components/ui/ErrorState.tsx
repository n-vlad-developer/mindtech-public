import { RotateCw, WifiOff } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { StatusMessage } from "./StatusMessage";
import s from "./StatusMessage.module.css";

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <StatusMessage
      tone="danger"
      role="alert"
      icon={<WifiOff size={22} strokeWidth={1.9} />}
      title={t.states.errorTitle}
      text={t.states.errorText}
      action={
        onRetry && (
          <button type="button" className={s.button} onClick={onRetry}>
            <RotateCw size={16} strokeWidth={2.2} aria-hidden="true" />
            {t.states.retry}
          </button>
        )
      }
    />
  );
}
