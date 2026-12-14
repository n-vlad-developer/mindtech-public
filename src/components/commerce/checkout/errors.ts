import type { TextKey } from "../../../i18n/strings";
import { ApiError } from "../../../services/api";

export const FAILED: TextKey = "Не удалось обновить данные. Попробуйте ещё раз.";
export const CHANGED: TextKey = "Условия изменились. Проверьте заказ и подтвердите снова.";

/** Russian source text of the message (translated where it is shown). */
export function errorText(e: unknown): TextKey {
  if (e instanceof Error && e.message === "storage")
    return "Сохранение в браузере недоступно. Разрешите его для оформления.";
  if (e instanceof ApiError) {
    if (e.status === 429) return "Слишком много запросов. Подождите перед повтором.";
    if (e.status === 409) return CHANGED;
    if (e.status === 400) return "Проверьте поля и выбранные добавки.";
  }
  return FAILED;
}

/** The backend's own explanation of a refusal ({"detail": "..."}), shown as it is. */
export function apiDetail(e: unknown): string {
  if (!(e instanceof ApiError) || !e.body || typeof e.body !== "object") return "";
  const detail = (e.body as { detail?: unknown }).detail;
  return typeof detail === "string" ? detail.trim().slice(0, 300) : "";
}
