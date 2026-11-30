import { Armchair, Check } from "lucide-react";
import { useContent, useT } from "../../../i18n/strings";
import type { Availability } from "../../../types/public-api";
import { FloorPlan } from "../FloorPlan";
import s from "../Commerce.module.css";

/** Selection keys: "vip:{hallId}" for a whole VIP hall, "table:{hallId}:{tableId}" for a table. */
export function TablePicker({
  availability,
  guests,
  selection,
  busy,
  onSelect,
}: {
  availability: Availability;
  guests: number;
  selection: string;
  busy: boolean;
  onSelect: (key: string) => void;
}) {
  const tr = useT();
  const content = useContent();
  return (
    <>
      <div className={s.halls}>
        {availability.halls.map((h) => (
          <section key={h.id}>
            <div className={s.hallHeading}>
              <div>
                <span>{tr("Выберите стол")}</span>
                <h3>{content(h.name)}</h3>
              </div>
              <Armchair size={24} />
            </div>
            {h.plan_url && <FloorPlan key={h.plan_url} url={h.plan_url} hall={content(h.name)} />}
            <div className={s.tableGrid}>
              {h.is_vip && h.vip_available && (
                <button
                  disabled={busy}
                  aria-pressed={selection === `vip:${h.id}`}
                  onClick={() => onSelect(`vip:${h.id}`)}
                >
                  {tr("Весь VIP-зал")}
                </button>
              )}
              {h.tables.map((t) => {
                const key = `table:${h.id}:${t.id}`;
                const tooSmall = t.capacity != null && guests > t.capacity;
                return (
                  <button
                    disabled={busy || !t.available || tooSmall}
                    key={t.id}
                    aria-pressed={selection === key}
                    onClick={() => onSelect(key)}
                  >
                    <span className={s.tableIcon}>
                      <Armchair size={25} />
                      {selection === key && <Check size={14} />}
                    </span>
                    <strong>
                      {tr("Стол")} {t.number}
                    </strong>
                    <small className={s.tableAvailability}>
                      {tr(
                        !t.available
                          ? "Занят"
                          : tooSmall
                            ? "Недостаточно мест"
                            : selection === key
                              ? "Выбран"
                              : "Доступен",
                      )}
                    </small>
                    {t.capacity != null && (
                      <small>
                        {tr("Гостей")}: {t.capacity}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      {!availability.halls.length && <p className={s.empty}>{tr("Свободных мест нет")}</p>}
    </>
  );
}
