import { Banknote, CreditCard, Landmark, QrCode } from "lucide-react";
import { useMoney } from "../../i18n/money";
import { useT, type TextKey } from "../../i18n/strings";
import type { PickupOrder } from "../../types/public-api";
import { pickupTerminal } from "../../utils/order";
import { formatPhone, phoneDigits } from "../../utils/phone";
import { bankName, orderPayment, paymentLink, qrName } from "../../utils/payment";
import { BANK_LOGOS } from "./checkout/banks";
import s from "./Commerce.module.css";

/**
 * How the order is paid, in the order panel.
 * - Invoice in the bank app (remote): the venue issues it by hand to the guest's phone for the
 *   order total; payment_ready says it has been issued (not that it is paid). No link.
 * - Kaspi / Halyk Рестораны: the payment link opens from the footer once it is ready
 *   (payment_ready and an HTTPS payment_url).
 * - Older orders: card or cash at pickup.
 * Instructions disappear once the order is collected; nothing is shown for a cancelled one.
 */
export function OrderPayment({ order }: { order: PickupOrder }) {
  const tr = useT();
  const money = useMoney();
  if (order.status === "cancelled") return null;
  const { code, bank: invoiceBank, remote } = orderPayment(order);
  if (!code) return null;
  const done = pickupTerminal(order.status);
  const total = money(Number(order.order.total), order.currency);
  const qrBank = /^([a-z0-9]+)_qr$/i.exec(code)?.[1]?.toLowerCase() || "";
  const bank = remote ? invoiceBank : qrBank;
  const digits = phoneDigits(order.phone || "");
  const phone = digits.length === 10 ? `+7 ${formatPhone(digits)}` : order.phone;
  const params = { bank: bankName(bank), total, phone };

  let title: string;
  let text: TextKey | "" = "";
  let state: { label: TextKey; ready: boolean } | null = null;
  if (remote) {
    const ready = order.payment_ready === true;
    title = tr(ready ? "Счёт выставлен в {bank}" : "Счёт в {bank}", params);
    if (!done) {
      text = ready
        ? "Откройте приложение {bank} и оплатите счёт на {total}."
        : "Заведение выставит счёт на номер {phone} на сумму {total}. Оплатите его в приложении {bank}.";
      state = { label: ready ? "Счёт выставлен" : "Ожидайте счёт", ready };
    }
  } else if (qrBank) {
    title = qrName(qrBank);
    if (!done)
      text = paymentLink(order)
        ? "Нажмите «Перейти к оплате», чтобы оплатить заказ."
        : "Ссылка на оплату появится здесь, когда заведение её подготовит.";
  } else if (code === "card") title = tr("Картой при получении");
  else if (code === "cash") title = tr("Наличными при получении");
  else title = order.payment_method || code;

  const logo = BANK_LOGOS[bank];
  const Icon =
    code === "cash" ? Banknote : code === "card" ? CreditCard : qrBank ? QrCode : Landmark;
  return (
    <section className={s.orderPayment} aria-label={tr("Оплата")}>
      <span className={s.paymentMark} data-bank={bank || undefined} aria-hidden="true">
        {logo ? <img src={logo} alt="" width={40} height={40} /> : <Icon size={20} />}
      </span>
      <div>
        <small>{tr("Оплата")}</small>
        <strong>{title}</strong>
        {text && <p>{tr(text, params)}</p>}
      </div>
      {state && (
        <span className={s.paymentState} data-ready={state.ready ? "" : undefined}>
          {tr(state.label)}
        </span>
      )}
    </section>
  );
}
