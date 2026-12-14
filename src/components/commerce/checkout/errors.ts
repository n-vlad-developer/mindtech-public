import type { TextKey } from "../../../i18n/strings";
import { ApiError } from "../../../services/api";

export const FAILED: TextKey = "Не удалось обновить данные. Попробуйте ещё раз.";
export const CHANGED: TextKey = "Условия изменились. Проверьте заказ и подтвердите снова.";

/** The backend's machine-readable reason ({"code": "payment_method_unavailable"}), or "". */
export function apiCode(e: unknown): string {
  if (!(e instanceof ApiError) || !e.body || typeof e.body !== "object") return "";
  const code = (e.body as { code?: unknown }).code;
  return typeof code === "string" ? code : "";
}

/** The backend's own explanation of a refusal ({"detail": "..."}), shown as it is. */
export function apiDetail(e: unknown): string {
  if (!(e instanceof ApiError) || !e.body || typeof e.body !== "object") return "";
  const detail = (e.body as { detail?: unknown }).detail;
  return typeof detail === "string" ? detail.trim().slice(0, 300) : "";
}

/**
 * A 400 in words: the detail, then each field's messages ({"fields": {"phone": ["…"]}}).
 * Field names are left out: the messages name the problem themselves.
 */
export function apiProblems(e: unknown): string {
  const parts = [apiDetail(e)];
  const fields =
    e instanceof ApiError && e.body && typeof e.body === "object"
      ? (e.body as { fields?: unknown }).fields
      : null;
  if (fields && typeof fields === "object")
    for (const value of Object.values(fields as Record<string, unknown>))
      for (const message of Array.isArray(value) ? value : [value])
        if (typeof message === "string" && message.trim()) parts.push(message.trim());
  return [...new Set(parts.filter(Boolean))].join(" ").slice(0, 500);
}

/** Russian source text of the message (translated where it is shown). */
export function errorText(e: unknown): TextKey {
  if (e instanceof Error && e.message === "storage")
    return "Сохранение в браузере недоступно. Разрешите его для оформления.";
  if (e instanceof ApiError) {
    if (e.status === 429) return "Слишком много запросов. Подождите перед повтором.";
    if (e.status === 409 && apiCode(e) === "payment_method_unavailable")
      return "Этот способ оплаты сейчас недоступен. Выберите другой.";
    if (e.status === 409 && apiCode(e) === "pickup_disabled")
      return "Сейчас заведение не принимает заказы на самовывоз";
    if (e.status === 409) return CHANGED;
    if (e.status === 400) return "Проверьте поля и выбранные добавки.";
  }
  return FAILED;
}
