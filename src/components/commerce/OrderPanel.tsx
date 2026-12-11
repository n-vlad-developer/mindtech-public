import { useState } from "react";
import { Check, Clock, ShoppingBag, MapPin, ArrowUpRight, CreditCard, XCircle } from "lucide-react";
import { useNow } from "../../hooks/useNow";
import { useI18n } from "../../i18n/context";
import { useContent, useT, type TextKey } from "../../i18n/strings";
import { useMoney } from "../../i18n/money";
import { cancelPickup } from "../../services/orders.service";
import { toast } from "../../services/toast";
import { readOwner } from "../../services/operations";
import { pickupCancellable, safeLink } from "../../utils/order";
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
  error: TextKey | "";
  refresh: () => void;
  update: (o: PickupOrder) => void;
  close: () => void;
}) {
  const tr = useT();
  const content = useContent();
  const { locale } = useI18n();
  const money = useMoney();
  const { slug, boot } = useCommerce();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const now = useNow();
  const cancellable = order ? pickupCancellable(order, now) : false;
  // An accepted order inside the 24-hour window: say why there is no cancel button.
  const lateForCancel = Boolean(order && order.status === "accepted" && !cancellable);
  const statuses: Record<string, TextKey> = {
    submitted: "Заказ отправлен",
    accepted: "Принят в работу",
    collected: "Заказ получен",
    cancelled: "Отменён",
  };
  async function cancel() {
    if (!order || busy || !pickupCancellable(order, Date.now())) return;
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    setFailure(false);
    try {
      update(await cancelPickup(slug, readOwner(slug, "pickup"), order.order.id));
      setConfirm(false);
      toast.neutral("Заказ #{id} отменён", {
        params: { id: order.order.id },
        text: "Можно оформить новый заказ в любое время.",
      });
    } catch {
      setFailure(true);
      toast.error("Не удалось отменить заказ", {
        text: "Проверьте подключение к интернету и попробуйте ещё раз.",
      });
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
                    {content(l.name)} × {l.qty}
                    {l.modifiers.map((m, i) => (
                      <small key={i}>
                        {content(m.name)} × {m.qty}
                      </small>
                    ))}
                  </span>
                  <strong>{money(Number(l.line_total), order.currency)}</strong>
                </div>
              ))}
            </section>
            {cancellable &&
              (confirm ? (
                <ConfirmBox
                  title={tr("Отменить заказ #{id}?", { id: order.order.id })}
                  confirmLabel={tr("Да, отменить")}
                  busy={busy}
                  onConfirm={cancel}
                  onCancel={() => setConfirm(false)}
                />
              ) : (
                <button className={s.cancelButton} disabled={busy} onClick={cancel}>
                  <XCircle size={19} aria-hidden="true" />
                  {tr("Отменить заказ")}
                </button>
              ))}
            {lateForCancel && (
              <p className={s.cancelNote}>
                {tr("Принятый заказ можно отменить не позже чем за 24 часа до выдачи.")}
              </p>
            )}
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
