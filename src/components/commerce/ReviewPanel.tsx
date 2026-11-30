import { Consent, ContactFields } from "./CheckoutFields";
import { useId, useRef, useState } from "react";
import { Check, MessageSquare, Star } from "lucide-react";
import { appConfig } from "../../config/app.config";
import { useText } from "../../i18n/runtime";
import { ApiError, post, publicPath } from "../../services/api";
import { safeLink } from "../../utils/order";
import { Modal } from "./Modal";
import s from "./Commerce.module.css";

type Review = {
  key: string;
  stars: number;
  stage: "pending" | "feedback" | "thanks";
};
type Reply = { stars: number; next: "feedback" | "2gis" | "thanks"; url?: string };

export function ReviewPanel({
  slug,
  venue,
  close,
}: {
  slug: string;
  venue: string;
  close: () => void;
}) {
  const tr = useText();
  const formId = useId();
  const storage = "q1:review:v1:" + appConfig.apiBaseUrl + ":" + slug;
  const [review, setReview] = useState<Review | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) || "null");
      return saved &&
        typeof saved.key === "string" &&
        ["pending", "feedback", "thanks"].includes(saved.stage) &&
        Number.isInteger(saved.stars) &&
        saved.stars >= 1 &&
        saved.stars <= 5
        ? saved
        : null;
    } catch {
      return null;
    }
  });
  const [hovered, setHovered] = useState(0);
  const score = review?.stars || hovered;
  const descriptions = [
    "Выберите оценку",
    "Очень плохо",
    "Плохо",
    "Нормально",
    "Хорошо",
    "Отлично",
  ];
  const [agreed, setAgreed] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  function save(next: Review) {
    localStorage.setItem(storage, JSON.stringify(next));
    setReview(next);
  }
  async function submit(stars: number, feedback?: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const entry = review ?? { key: crypto.randomUUID(), stars, stage: "pending" as const };
      save(entry);
      if (entry.stage === "feedback") {
        await post(publicPath(slug, "reviews/feedback/"), {
          submission_key: entry.key,
          message: feedback || message.trim(),
        });
        save({ ...entry, stage: "thanks" });
      } else {
        const result = await post<Reply>(publicPath(slug, "reviews/"), {
          submission_key: entry.key,
          stars: entry.stars,
        });
        save({
          ...entry,
          stars: result.stars,
          stage: result.next === "feedback" ? "feedback" : "thanks",
        });
        const link = safeLink(result.url);
        if (result.next === "2gis" && link) window.location.assign(link);
      }
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 429
          ? "Слишком много запросов. Подождите перед повтором."
          : "Не удалось обновить данные. Попробуйте ещё раз.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Modal
      className={s.reviewModal}
      title={tr(review?.stage === "feedback" ? "Обратная связь" : "Оценить заведение")}
      onClose={() => {
        if (!busy) close();
      }}
    >
      <div className={s.reviewBody} aria-busy={busy}>
        <p className={s.reviewVenue}>{venue}</p>
        {review?.stage === "thanks" ? (
          <>
            <div className={s.reviewDoneIcon}>
              <Check size={32} />
            </div>
            <div className={s.reviewCopy} role="status">
              <h3>{tr("Спасибо за отзыв!")}</h3>
              <p>{tr("Ваше мнение помогает нам становиться лучше.")}</p>
            </div>
            <div className={s.reviewSavedStars} aria-label={review.stars + "/5"}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={20}
                  fill={n <= review.stars ? "currentColor" : "none"}
                  data-filled={n <= review.stars}
                />
              ))}
            </div>
            <button className={s.primary} onClick={close}>
              {tr("Вернуться к меню")}
            </button>
          </>
        ) : review?.stage === "feedback" ? (
          <form
            id={formId}
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault();
              if (!agreed || !reason) return;
              const data = new FormData(e.currentTarget);
              void submit(
                review.stars,
                [
                  "Имя: " + String(data.get("name")).trim(),
                  "Телефон: " + data.get("phone"),
                  "Причина: " + reason,
                  "",
                  message.trim(),
                ].join("\n"),
              );
            }}
          >
            <div className={s.reviewFeedbackIntro}>
              <span className={s.feedbackIcon}>
                <MessageSquare size={24} />
              </span>
              <p>
                {tr(
                  "Если во время посещения что-то пошло не так, расскажите нам. Обращение будет передано руководству заведения.",
                )}
              </p>
            </div>
            <div className={s.feedbackContacts}>
              <ContactFields />
            </div>
            <p className={s.reviewHint}>
              {tr("Контактные данные используются только для связи по вашему обращению.")}
            </p>
            <fieldset className={s.feedbackReasons} disabled={busy}>
              <legend>{tr("Причина обращения")}</legend>
              <div>
                {["Качество блюд", "Обслуживание", "Время ожидания", "Другое"].map((v) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="reason"
                      value={v}
                      checked={reason === v}
                      required
                      onChange={() => setReason(v)}
                    />
                    <span>{tr(v)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              <span className={s.reviewFeedbackLabel}>
                {tr("Подробности")}{" "}
                <small className={s.reviewCounter}>{message.length} / 4600</small>
              </span>
              <textarea
                disabled={busy}
                required
                placeholder={tr("Расскажите подробнее, что произошло")}
                maxLength={4600}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <Consent checked={agreed} onChange={setAgreed} />
          </form>
        ) : (
          <>
            <div className={s.reviewCopy}>
              <h3>{tr("Как вам у нас?")}</h3>
              <p>{tr("Нажмите на звезду, чтобы оставить оценку")}</p>
            </div>
            <div className={s.reviewStars} onMouseLeave={() => setHovered(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={busy || Boolean(review && review.stars !== n)}
                  aria-label={tr("Оценить заведение") + " " + n + "/5"}
                  data-filled={n <= score}
                  onMouseEnter={() => setHovered(n)}
                  onFocus={() => setHovered(n)}
                  onBlur={() => setHovered(0)}
                  onClick={() => submit(n)}
                >
                  <Star size={34} strokeWidth={1.6} fill={n <= score ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <p className={s.reviewScore} aria-live="polite">
              {tr(busy ? "Отправляем…" : descriptions[score])}
            </p>
          </>
        )}
        {error && (
          <p className={s.notice} role="alert">
            {tr(error)}
          </p>
        )}
      </div>
      {review?.stage === "feedback" && (
        <footer className={s.feedbackFooter}>
          <button
            type="submit"
            form={formId}
            className={s.primary}
            disabled={busy || !agreed || !reason || !message.trim()}
          >
            {tr(busy ? "Отправляем…" : "Отправить обращение")}
          </button>
        </footer>
      )}
    </Modal>
  );
}
