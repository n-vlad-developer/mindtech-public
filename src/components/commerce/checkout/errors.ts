import { ApiError } from "../../../services/api";

export const FAILED = "Не удалось обновить данные. Попробуйте ещё раз.";
export const CHANGED = "Условия изменились. Проверьте заказ и подтвердите снова.";

/** Russian source text of the message (translated where it is shown). */
export function errorText(e: unknown) {
  if (e instanceof Error && e.message === "storage")
    return "Сохранение в браузере недоступно. Разрешите его для оформления.";
  if (e instanceof ApiError) {
    if (e.status === 429) return "Слишком много запросов. Подождите перед повтором.";
    if (e.status === 409) return CHANGED;
    if (e.status === 400) return "Проверьте поля и выбранные добавки.";
  }
  return FAILED;
}
