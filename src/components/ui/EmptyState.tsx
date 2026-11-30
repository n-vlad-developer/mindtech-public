import { Store } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { StatusMessage } from "./StatusMessage";

export function EmptyState() {
  const { t } = useI18n();
  return (
    <StatusMessage
      icon={<Store size={22} strokeWidth={1.9} />}
      title={t.states.emptyTitle}
      text={t.states.emptyText}
    />
  );
}
