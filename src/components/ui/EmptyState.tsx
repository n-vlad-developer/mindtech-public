import { Store } from "lucide-react";
import { useT } from "../../i18n/strings";
import { StatusMessage } from "./StatusMessage";

export function EmptyState() {
  const tr = useT();
  return (
    <StatusMessage
      icon={<Store size={22} strokeWidth={1.9} />}
      title={tr("Заведений пока нет")}
      text={tr("Как только заведения Караганды подключатся, они появятся здесь.")}
    />
  );
}
