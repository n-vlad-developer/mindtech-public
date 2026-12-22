import { MessageSquare, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { useMoney } from "../../../i18n/money";
import { useContent, useT } from "../../../i18n/strings";
import type { Bootstrap, CartLine } from "../../../types/public-api";
import { lineCents } from "../../../utils/order";
import { CheckoutForm } from "../checkout/CheckoutForm";
import { ConfirmBox } from "../ConfirmBox";
import { FoodImage, Quantity } from "../DishCard";
import type { Checkout } from "../hooks/useCheckout";
import { Modal } from "../Modal";
import s from "../Commerce.module.css";

interface Amounts {
  subtotal: number;
  discount: number;
  total: number;
}

/** Cart dialog: lines and order notes, then the pickup details step (`checkout.open`). */
export function CartPanel({
  boot,
  lines,
  amounts,
  currency,
  canOrder,
  checkout,
  onClear,
  close,
}: {
  boot: Bootstrap | null;
  lines: CartLine[];
  /** In major units (tenge), already discounted. */
  amounts: Amounts;
  currency: string;
  canOrder: boolean;
  checkout: Checkout;
  onClear: () => void;
  close: () => void;
}) {
  const tr = useT();
  const content = useContent();
  const money = useMoney();
  const [confirmClear, setConfirmClear] = useState(false);
  const { busy, notice } = checkout;
  const step = checkout.open && boot;

  return (
    <Modal
      title={tr(checkout.open ? "Самовывоз" : "Корзина")}
      onClose={() => {
        if (!busy) close();
      }}
    >
      <div className={s.cartContent}>
        <div className={s.cartVenue}>
          <div>
            <span className={s.eyebrow}>{tr("ВАШ ЗАКАЗ ИЗ")}</span>
            <h2>{boot?.venue.name}</h2>
          </div>
          {lines.length > 0 && (
            <button
              disabled={busy || confirmClear}
              className={s.iconButton}
              aria-label={tr("Очистить корзину")}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        {confirmClear && lines.length > 0 && (
          <ConfirmBox
            title={tr("Очистить корзину?")}
            confirmLabel={tr("Да, очистить")}
            onConfirm={() => {
              onClear();
              checkout.setOpen(false);
              setConfirmClear(false);
            }}
            onCancel={() => setConfirmClear(false)}
          />
        )}
        {notice && (
          <p className={s.notice} role="alert">
            {tr(notice)}
            {checkout.problems && <small className={s.noticeDetail}>{checkout.problems}</small>}
          </p>
        )}
        {!canOrder && (
          <p className={s.notice}>{tr("Сейчас заведение не принимает заказы на самовывоз")}</p>
        )}
        {!lines.length ? (
          <div className={s.empty}>
            <ShoppingBag size={40} />
            <h3>{tr("Здесь будет что-то вкусное")}</h3>
            <button className={s.primary} onClick={close}>
              {tr("Выбрать блюда")}
            </button>
          </div>
        ) : step ? (
          <CheckoutForm boot={boot} checkout={checkout} />
        ) : (
          <>
            <div className={s.cartLines}>
              {lines.map((l) => (
                <div className={s.cartLine} key={l.key}>
                  <div className={s.cartImage}>
                    <FoodImage dish={l.item} />
                  </div>
                  <div className={s.lineInfo}>
                    <h3>{content(l.item.name)}</h3>
                    {l.modifiers.map((m) => (
                      <p key={m.id}>
                        {content(m.name)} × {m.qty}
                      </p>
                    ))}
                    {l.comment && <p>{l.comment}</p>}
                    <strong>{money(lineCents(l) / 100, l.item.currency)}</strong>
                  </div>
                  <Quantity id={l.key} name={content(l.item.name)} />
                </div>
              ))}
            </div>
            <button className={s.secondary} onClick={close}>
              <Plus size={16} />
              {tr("Добавить ещё блюда")}
            </button>
            <div className={s.extras}>
              <label className={s.comment}>
                <span>
                  <MessageSquare size={18} />
                  {tr("Пожелания к заказу")}
                </span>
                <textarea
                  maxLength={900}
                  value={checkout.comment}
                  onChange={(e) => checkout.setComment(e.target.value)}
                  placeholder={tr("Например, без лука")}
                />
              </label>
            </div>
          </>
        )}
      </div>
      {lines.length > 0 && (
        <div className={s.cartFooter}>
          <div className={s.totals}>
            <span>{tr("Блюда")}</span>
            <span>{money(amounts.subtotal, currency)}</span>
            {amounts.discount > 0 && (
              <>
                <span className={s.saving}>{tr("Скидка на самовывоз")}</span>
                <span className={s.saving}>−{money(amounts.discount, currency)}</span>
              </>
            )}
          </div>
          <div className={s.checkoutRow}>
            <div>
              <small>{tr("Итого")}</small>
              <strong>{money(amounts.total, currency)}</strong>
            </div>
            {checkout.open ? (
              <button
                disabled={busy || !canOrder || !checkout.time || !checkout.agreed}
                className={s.primary}
                type="submit"
                form="checkout"
              >
                {tr(busy ? "Отправляем…" : "Подтвердить заказ")}
              </button>
            ) : (
              <button disabled={busy || !canOrder} className={s.primary} onClick={checkout.start}>
                {tr(busy ? "Проверяем заказ…" : "К оформлению")}
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
