import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  CreditCard,
  MapPin,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { navigate, venuePath } from "../../app/navigation";
import { useNow } from "../../hooks/useNow";
import { useI18n } from "../../i18n/context";
import { useContent, useT, type TextKey } from "../../i18n/strings";
import { useMoney } from "../../i18n/money";
import { cancelPickup } from "../../services/orders.service";
import { toast } from "../../services/toast";
import { readOwner } from "../../services/operations";
import { pickupCancellable, pickupTerminal, pickupTooLateToCancel } from "../../utils/order";
import { paymentLink } from "../../utils/payment";
import { apiDetail } from "./checkout/errors";
import { OrderPayment } from "./OrderPayment";
import type { PickupOrder } from "../../types/public-api";
import { Modal } from "./Modal";
import { ConfirmBox } from "./ConfirmBox";
import s from "./Commerce.module.css";

/** The venue of the order, from the venue page or (for an order elsewhere) from the catalog. */
export interface OrderVenue {
  name: string;
  timezone: string;
  address?: string;
}

export function OrderPanel({
  slug,
  venue,
  elsewhere = false,
  order,
  error,
  refresh,
  update,
  close,
}: {
  slug: string;
  venue: OrderVenue;
  /** Opened outside the venue page (catalog, another venue): offer a way to the venue. */
  elsewhere?: boolean;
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
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const now = useNow();
  // The backend decides (can_cancel, with the 24-hour rule); inside the window, say why not.
  const cancellable = order ? pickupCancellable(order) : false;
  const lateForCancel = order ? pickupTooLateToCancel(order, now) : false;
  const statuses: Record<string, TextKey> = {
    submitted: "Заказ отправлен",
    accepted: "Принят в работу",
    collected: "Заказ получен",
    cancelled: "Отменён",
  };
  async function cancel() {
    if (!order || busy || !pickupCancellable(order)) return;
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
    } catch (e) {
      // A refusal (409) comes with the backend's reason; otherwise it is the connection.
      const detail = apiDetail(e);
      setFailure(!detail);
      setConfirm(false);
      toast.error("Не удалось отменить заказ", {
        text: detail ? "{detail}" : "Проверьте подключение к интернету и попробуйте ещё раз.",
        params: { detail },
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
        timeZone: venue.timezone,
      }).format(new Date(order.pickup_at))
    : "";
  const payment = order ? paymentLink(order) : "";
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
                #{order.order.id} · {venue.name}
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
                  {tr("Время по часовому поясу заведения")}: {venue.timezone}
                </p>
              </div>
            </div>
            {venue.address && (
              <p className={s.addressLine}>
                <MapPin size={16} />
                {venue.address}
              </p>
            )}
            {elsewhere && (
              <button
                type="button"
                className={s.venueLink}
                onClick={() => navigate(venuePath(slug))}
              >
                {tr("Открыть меню «{venue}»", { venue: venue.name })}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
            {order.kitchen_confirmed && <p className={s.saving}>{tr("Кухня подтвердила заказ")}</p>}
            <OrderPayment order={order} />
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
            {payment && !pickupTerminal(order.status) && (
              <a className={s.primary} href={payment} target="_blank" rel="noopener noreferrer">
                <CreditCard size={20} />
                {tr("Перейти к оплате")}
                <ArrowUpRight size={18} />
              </a>
            )}
          </div>
          {payment && !pickupTerminal(order.status) && (
            <p className={s.paymentNote}>{tr("Оплата подтверждается заведением")}</p>
          )}
        </footer>
      )}
    </Modal>
  );
}
