import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingBag, MessageSquare } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { useContent, useT } from "../../i18n/strings";
import { useMoney } from "../../i18n/money";
import { getModifiers } from "../../services/menu.service";
import type { Item, ModifierGroup } from "../../types/public-api";
import { modifierValid, cents } from "../../utils/order";
import { Modal } from "./Modal";
import { FoodImage } from "./DishCard";
import { useCommerce } from "./commerce-context";
import s from "./Commerce.module.css";
export function ItemPanel({ item, close }: { item: Item; close: () => void }) {
  const { locale } = useI18n();
  const tr = useT();
  const content = useContent();
  const money = useMoney();
  const { slug, add, canOrder } = useCommerce();
  const [groups, setGroups] = useState<ModifierGroup[] | null>(item.has_modifiers ? null : []);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [addError, setAddError] = useState(false);
  const [qty, setQty] = useState(1);
  useEffect(() => {
    if (!item.has_modifiers) return;
    const ac = new AbortController();
    getModifiers(slug, item.id, locale, ac.signal).then(
      (d) => {
        setGroups(d.modifier_groups);
        setError(false);
      },
      () => {
        if (!ac.signal.aborted) setError(true);
      },
    );
    return () => ac.abort();
  }, [slug, item.id, item.has_modifiers, locale, attempt]);
  const mods =
    groups?.flatMap((g) =>
      g.items.filter((m) => selected[m.id]).map((m) => ({ ...m, qty: selected[m.id] })),
    ) || [];
  const price = (cents(item.price) + mods.reduce((n, m) => n + cents(m.price) * m.qty, 0)) / 100;
  return (
    <Modal title={content(item.name)} onClose={close} className={s.itemModal}>
      <div className={s.itemLayout} data-has-image={Boolean(item.image_src || item.image_url)}>
        {(item.image_src || item.image_url) && (
          <div className={s.itemPhoto}>
            <FoodImage dish={item} />
          </div>
        )}
        <div className={s.itemContent}>
          <h3 className={s.itemTitle}>{content(item.name)}</h3>
          <strong className={s.itemPrice}>{money(Number(item.price), item.currency)}</strong>
          {item.description && <p className={s.itemDescription}>{content(item.description)}</p>}
          <div className={s.heroTags}>
            {item.weight != null && (
              <span>
                {item.weight} {item.weight_unit}
              </span>
            )}
            {item.allergens?.map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
          {error ? (
            <div className={s.empty}>
              <p role="alert">{tr("Не удалось обновить данные. Попробуйте ещё раз.")}</p>
              <button
                className={s.secondary}
                onClick={() => {
                  setError(false);
                  setAttempt((n) => n + 1);
                }}
              >
                {tr("Повторить")}
              </button>
            </div>
          ) : groups === null ? (
            <p role="status">{tr("Загружаем меню…")}</p>
          ) : (
            groups.map((g) => (
              <section className={s.modifierGroup} key={g.id}>
                <h3>
                  {content(g.name)} {g.required && <small>{tr("Обязательно")}</small>}
                </h3>
                <p className={s.muted}>
                  {tr("Выберите от")} {Math.max(g.min_select, g.required ? 1 : 0)}
                  {g.max_select > 0 ? ` ${tr("до")} ${g.max_select}` : ""}
                </p>
                {g.items.map((m) => (
                  <div className={s.modifierRow} key={m.id}>
                    <div>
                      {content(m.name)}
                      <small>{money(Number(m.price), m.currency)}</small>
                    </div>
                    <div className={s.quantity}>
                      <button
                        disabled={!selected[m.id]}
                        aria-label={`${tr("Убрать")} ${content(m.name)}`}
                        onClick={() =>
                          setSelected((p) => ({ ...p, [m.id]: Math.max(0, (p[m.id] || 0) - 1) }))
                        }
                      >
                        <Minus size={16} />
                      </button>
                      <span>{selected[m.id] || 0}</span>
                      <button
                        aria-label={`${tr("Добавить")} ${content(m.name)}`}
                        disabled={
                          !m.is_available ||
                          (selected[m.id] || 0) >= 99 ||
                          (g.max_select > 0 &&
                            g.items.reduce((n, m) => n + (selected[m.id] || 0), 0) >= g.max_select)
                        }
                        onClick={() => setSelected((p) => ({ ...p, [m.id]: (p[m.id] || 0) + 1 }))}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            ))
          )}
          {canOrder && (
            <label className={s.itemNote}>
              <span>
                <MessageSquare size={16} />
                {tr("Пожелания к блюду")}
              </span>
              <textarea
                rows={3}
                placeholder={tr("Например, без лука")}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
          )}
        </div>
      </div>
      {canOrder && (
        <div className={s.itemFooter}>
          {addError && (
            <p className={s.notice} role="alert">
              {tr("Не удалось добавить блюдо. Проверьте валюту и количество в корзине.")}
            </p>
          )}
          <div className={s.quantity} role="group" aria-label={tr("Количество")}>
            <button
              type="button"
              disabled={qty <= 1}
              aria-label={`${tr("Убрать")} ${content(item.name)}`}
              onClick={() => setQty((n) => Math.max(1, n - 1))}
            >
              <Minus size={16} />
            </button>
            <span aria-live="polite">{qty}</span>
            <button
              type="button"
              disabled={qty >= 99}
              aria-label={`${tr("Добавить")} ${content(item.name)}`}
              onClick={() => setQty((n) => Math.min(99, n + 1))}
            >
              <Plus size={16} />
            </button>
          </div>
          <button
            className={s.primary}
            disabled={error || !groups || !modifierValid(groups, selected) || !item.is_available}
            onClick={() => {
              if (add(item, mods, comment, qty)) close();
              else setAddError(true);
            }}
          >
            <span>
              <ShoppingBag size={18} />
              {tr("В корзину")}
            </span>
            <strong>{money(price * qty, item.currency)}</strong>
          </button>
        </div>
      )}
    </Modal>
  );
}
