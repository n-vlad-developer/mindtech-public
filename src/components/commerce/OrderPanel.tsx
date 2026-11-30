import { useState } from "react";
import { Check, Clock, ShoppingBag, MapPin, ArrowUpRight, CreditCard } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { useText } from "../../i18n/runtime";
import { useMoney } from "../../i18n/commerce";
import { post, publicPath } from "../../services/api";
import { readOwner } from "../../services/operations";
import { safeLink } from "../../utils/order";
import type { PickupOrder } from "../../types/public-api";
import { Modal } from "./Modal";
import { ConfirmBox } from "./ConfirmBox";
import { useCommerce } from "./commerce-context";
import s from "./Commerce.module.css";
export function OrderPanel({
  order,
  error,
  refresh,
  update,
  close,
}: {
  order: PickupOrder | null;
  error: string;
  refresh: () => void;
  update: (o: PickupOrder) => void;
  close: () => void;
}) {
  const tr = useText();
  const { locale } = useI18n();
  const money = useMoney();
  const { slug, boot } = useCommerce();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const statuses: Record<string, string> = {
    submitted: "Заказ отправлен",
    accepted: "Принят в работу",
    collected: "Заказ получен",
    cancelled: "Отменён",
  };
  async function cancel() {
    if (!order || busy) return;
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    setFailure(false);
    try {
      update(
        await post<PickupOrder>(publicPath(slug, "pickup/cancel/"), {
          owner_key: readOwner(slug, "pickup"),
          order_id: order.order.id,
        }),
      );
      setConfirm(false);
    } catch {
      setFailure(true);
      refresh();
    } finally {
      setBusy(false);
    }
  }
  const date = order
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: boot?.pickup.timezone || "Asia/Almaty",
      }).format(new Date(order.pickup_at))
    : "";
  const payment = safeLink(order?.payment_url);
  return (
    <Modal title={tr("Мои заказы")} onClose={close} className={s.orderModal}>
      <div className={`${s.cartContent} ${s.orderScroll}`}>
        {(error || failure) && (
          <p className={s.notice} role="alert">
            {tr(error || "Не удалось обновить данные. Попробуйте ещё раз.")}
          </p>
        )}
        {!order ? (
          <div className={s.empty}>
            <ShoppingBag size={40} />
            <h3>{tr("Заказ не найден")}</h3>
          </div>
        ) : (
          <>
            <div className={s.orderHeading}>
              <div className={s.successIcon}>
                {order.status === "collected" ? <Check size={32} /> : <ShoppingBag size={32} />}
              </div>
              <span className={s.eyebrow}>
                #{order.order.id} · {boot?.venue.name}
              </span>
              <h2>{tr(statuses[order.status] || "Ожидает подтверждения")}</h2>
              {order.status === "submitted" && <p>{tr("Заведение подтвердит ваш заказ")}</p>}
            </div>
            <ol className={s.timeline}>
              {["submitted", "accepted", "collected"].map((state, i) => (
                <li
                  key={state}
                  data-active={
                    order.status !== "cancelled" &&
                    ["submitted", "accepted", "collected"].indexOf(order.status) >= i
                  }
                >
                  <span>{i + 1}</span>
                  {tr(statuses[state])}
                </li>
              ))}
            </ol>
            <div className={s.pickupBox}>
              <Clock size={22} />
              <div>
                <strong>{date}</strong>
                <p>
                  {tr("Время по часовому поясу заведения")}: {boot?.pickup.timezone}
                </p>
              </div>
            </div>
            {boot?.venue.address && (
              <p className={s.addressLine}>
                <MapPin size={16} />
                {boot.venue.address}
              </p>
            )}
            {order.kitchen_confirmed && <p className={s.saving}>{tr("Кухня подтвердила заказ")}</p>}
            <section className={s.orderItems}>
              <h3>{tr("Состав заказа")}</h3>
              {order.order.items.map((l) => (
                <div key={l.id}>
                  <span>
                    {tr(l.name)} × {l.qty}
                    {l.modifiers.map((m, i) => (
                      <small key={i}>
                        {tr(m.name)} × {m.qty}
                      </small>
                    ))}
                  </span>
                  <strong>{money(Number(l.line_total), order.currency)}</strong>
                </div>
              ))}
            </section>
            {order.can_cancel &&
              (confirm ? (
                <ConfirmBox
                  title={tr("Отменить заказ #{id}?").replace("{id}", String(order.order.id))}
                  confirmLabel={tr("Да, отменить")}
                  busy={busy}
                  onConfirm={cancel}
                  onCancel={() => setConfirm(false)}
                />
              ) : (
                <button className={s.cancelButton} disabled={busy} onClick={cancel}>
                  {tr("Отменить заказ")}
                </button>
              ))}
          </>
        )}
      </div>
      {order && (
        <footer className={s.orderPaymentFooter}>
          <div className={s.checkoutRow}>
            <div>
              <small>{tr("Итого")}</small>
              <strong>{money(Number(order.order.total), order.currency)}</strong>
            </div>
            {payment && order.status === "accepted" && (
              <a className={s.primary} href={payment} target="_blank" rel="noopener noreferrer">
                <CreditCard size={20} />
                {tr("Перейти к оплате")}
                <ArrowUpRight size={18} />
              </a>
            )}
          </div>
          {payment && order.status === "accepted" && (
            <p className={s.paymentNote}>{tr("Оплата подтверждается заведением")}</p>
          )}
        </footer>
      )}
    </Modal>
  );
}
