import { useState } from "react";
import { Expand, Minimize2, ImageOff, ExternalLink } from "lucide-react";
import { mediaUrl } from "../../services/api";
import { useText } from "../../i18n/runtime";
import s from "./Commerce.module.css";

export function FloorPlan({ url, hall }: { url: string; hall: string }) {
  const tr = useText();
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const src = mediaUrl(url);
  if (!src) return null;
  // A changed URL makes the browser really request the image again after a failure.
  const imageSrc = attempt ? `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}` : src;
  return (
    <div className={s.floorPlan}>
      <div className={s.floorPlanHead}>
        <span>{tr("План зала")}</span>
        <div>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-pressed={expanded}
            aria-label={tr(expanded ? "Уменьшить схему" : "Увеличить схему")}
          >
            {expanded ? <Minimize2 size={17} /> : <Expand size={17} />}
          </button>
          <a href={src} target="_blank" rel="noopener noreferrer" aria-label={tr("Открыть схему")}>
            <ExternalLink size={17} />
          </a>
        </div>
      </div>
      {failed ? (
        <div className={s.planError}>
          <ImageOff size={24} />
          <p>{tr("Не удалось загрузить схему")}</p>
          <button
            type="button"
            className={s.secondary}
            onClick={() => {
              setFailed(false);
              setLoaded(false);
              setAttempt((n) => n + 1);
            }}
          >
            {tr("Повторить")}
          </button>
        </div>
      ) : (
        <div
          className={s.planViewport}
          data-expanded={expanded}
          tabIndex={0}
          aria-label={tr("План зала") + " · " + hall}
        >
          {!loaded && (
            <span className={s.planLoading} role="status">
              {tr("Загружаем схему…")}
            </span>
          )}
          <img
            src={imageSrc}
            alt={tr("План зала") + " · " + hall}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        </div>
      )}
    </div>
  );
}
