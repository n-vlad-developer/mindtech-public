import { useEffect, useState } from "react";
import { useT } from "../../i18n/strings";
import s from "./CatalogSkeleton.module.css";

/** Delay before placeholders appear, so fast responses never flash a loading state. */
const SHOW_AFTER_MS = 250;

/** Loading placeholders for the catalog grid (used while a real API request is in flight). */
export function CatalogSkeleton({ count = 3 }: { count?: number }) {
  const tr = useT();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={s.grid} role="status" aria-busy="true" data-shown={shown}>
      <span className="visually-hidden">{tr("Загружаем заведения…")}</span>
      {Array.from({ length: count }, (_, index) => (
        <div className={s.card} key={index} aria-hidden="true">
          <div className={s.media} />
          <div className={s.body}>
            <div className={s.row}>
              <span className={s.logo} />
              <span className={s.lines}>
                <span className={s.line} style={{ width: "62%" }} />
                <span className={s.line} style={{ width: "38%" }} />
              </span>
            </div>
            <span className={s.line} style={{ width: "84%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
