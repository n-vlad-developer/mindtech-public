import { useNow } from "./useNow";
import { useText } from "../i18n/runtime";
import { openingStatus } from "../utils/opening";
import type { Venue } from "../types/public-api";
export function useOpeningStatus(schedule: Venue["opening_hours"], timezone?: string) {
  const now = useNow(),
    tr = useText(),
    state = openingStatus(schedule, timezone, now);
  return {
    closed: state?.closed ?? false,
    label: !state
      ? ""
      : state.closed
        ? tr("Сейчас закрыто")
        : state.remaining <= 30
          ? tr("Закроется через {n} мин").replace("{n}", String(state.remaining))
          : tr("Сейчас открыто"),
  };
}
