import { useState } from "react";
import { Plus, Minus, UtensilsCrossed } from "lucide-react";
import { mediaUrl } from "../../services/api";
import type { Item } from "../../types/public-api";
import { useMoney } from "../../i18n/money";
import { useContent, useT } from "../../i18n/strings";
import { useCommerce } from "./commerce-context";
import s from "./Commerce.module.css";
/**
 * Dish photo with a shimmer while it loads and a short fade-in once it arrives
 * (already cached photos appear at once); an icon when there is no photo or it fails.
 */
export function FoodImage({ dish }: { dish: Item }) {
  const content = useContent();
  const [failed, setFailed] = useState("");
  const [loaded, setLoaded] = useState<{ src: string; cached: boolean } | null>(null);
  const src = mediaUrl(dish.image_src || dish.image_url);
  if (!src || failed === src)
    return (
      <div className={s.foodFallback}>
        <UtensilsCrossed size={32} />
      </div>
    );
  const state = loaded?.src === src ? (loaded.cached ? "cached" : "fresh") : undefined;
  return (
    <img
      ref={(img) => {
        if (img?.complete && img.naturalWidth && !state) setLoaded({ src, cached: true });
      }}
      className={s.foodPhoto}
      data-loaded={state}
      src={src}
      alt={content(dish.name)}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded((prev) => (prev?.src === src ? prev : { src, cached: false }))}
      onError={() => setFailed(src)}
    />
  );
}
export function Quantity({ id, name }: { id: string; name: string }) {
  const { lines, change } = useCommerce();
  const tr = useT();
  const qty = lines.find((l) => l.key === id)?.qty || 0;
  return (
    <div className={s.quantity}>
      <button aria-label={`${tr("Убрать")} ${name}`} onClick={() => change(id, -1)}>
        <Minus size={16} />
      </button>
      <span aria-live="polite">{qty}</span>
      <button
        disabled={qty >= 99}
        aria-label={`${tr("Добавить")} ${name}`}
        onClick={() => change(id, 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
export function DishCard({ dish }: { dish: Item }) {
  const tr = useT();
  const content = useContent();
  const money = useMoney();
  const { canOrder, openDish, lines } = useCommerce();
  const dishLines = lines.filter((l) => l.item.id === dish.id);
  const inCart = dishLines.reduce((n, l) => n + l.qty, 0);
  // Same key format as add(): no modifiers, no note. Such a dish gets an inline stepper.
  const plainKey = JSON.stringify([dish.id, [], ""]);
  const stepper = !dish.has_modifiers && dishLines.length === 1 && dishLines[0].key === plainKey;
  return (
    <article className={s.dish} data-snow="cap">
      <button
        className={s.dishImage}
        onClick={() => openDish(dish)}
        aria-label={content(dish.name)}
      >
        <FoodImage dish={dish} />
        {dish.tags?.[0] && <span className={s.dishBadge}>{content(dish.tags[0])}</span>}
        {inCart > 0 && <span className={s.inCartBadge}>{tr("В корзине: {n}", { n: inCart })}</span>}
      </button>
      <div className={s.dishBody}>
        {dish.weight != null && (
          <span className={s.muted}>
            {dish.weight} {dish.weight_unit}
          </span>
        )}
        <h3>{content(dish.name)}</h3>
        {dish.description && <p>{content(dish.description)}</p>}
        <div className={s.dishBottom}>
          <strong>{money(Number(dish.price), dish.currency)}</strong>
          {canOrder && dish.is_available && stepper && (
            <Quantity id={plainKey} name={content(dish.name)} />
          )}
          {canOrder && dish.is_available && !stepper && (
            <button
              className={s.addButton}
              aria-label={`${tr("Добавить")} ${content(dish.name)}`}
              onClick={() => openDish(dish)}
            >
              <Plus size={18} />
              <span>{tr("Добавить")}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
