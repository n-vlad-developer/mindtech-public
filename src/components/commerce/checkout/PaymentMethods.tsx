import { Check, Landmark, QrCode } from "lucide-react";
import { useT, type TextKey } from "../../../i18n/strings";
import { mediaUrl } from "../../../services/api";
import { bankName, qrName, remoteBank, type PaymentOption } from "../../../utils/payment";
import { BANK_LOGOS } from "./banks";
import s from "../Commerce.module.css";

const linkBank = (code: string) => /^([a-z0-9]+)_qr$/i.exec(code)?.[1]?.toLowerCase() || "";
const logoOf = (option: PaymentOption, bank: string) =>
  (option.logo ? mediaUrl(option.logo) : "") || BANK_LOGOS[bank] || "";

/** What happens after the order is accepted, under the options. */
function hint(code: string): TextKey | "" {
  if (remoteBank(code))
    return "Когда заведение примет заказ, сотрудник выставит счёт в приложении {bank} на ваш номер телефона.";
  if (linkBank(code)) return "Ссылка на оплату появится в заказе, когда заведение её подготовит.";
  return "";
}

/**
 * Payment choice of the checkout (public menu contract):
 * - payment links (kaspi_qr, halyk_qr) are a button each: "Kaspi Рестораны", "Halyk Рестораны";
 * - invoices (remote_kaspi, remote_halyk) are one "Удалённая оплата" button, then the bank.
 *   Choosing it again after another method starts from the first bank, not the previous one.
 * A single option is still shown with its name.
 */
export function PaymentMethods({
  options,
  value,
  onChange,
}: {
  options: readonly PaymentOption[];
  value: string;
  onChange: (code: string) => void;
}) {
  const tr = useT();
  const links = options.filter((o) => linkBank(o.code));
  const invoices = options.filter((o) => remoteBank(o.code));
  const invoiceOn = invoices.some((o) => o.code === value);
  const help = hint(value);
  if (!options.length)
    return (
      <div className={s.paymentGroup}>
        <strong>{tr("Способ оплаты")}</strong>
        <p className={s.paymentHint}>{tr("Сейчас заведение не принимает оплату онлайн")}</p>
      </div>
    );
  return (
    <div className={s.paymentGroup} role="group" aria-label={tr("Способ оплаты")}>
      <strong>{tr("Способ оплаты")}</strong>
      <div>
        {links.map((option) => {
          const bank = linkBank(option.code);
          const logo = logoOf(option, bank);
          return (
            <button
              key={option.code}
              type="button"
              aria-pressed={value === option.code}
              data-bank={bank}
              onClick={() => onChange(option.code)}
            >
              <span className={s.paymentMark} aria-hidden="true">
                {logo ? <img src={logo} alt="" width={40} height={40} /> : <QrCode size={22} />}
              </span>
              <span className={s.paymentName}>{qrName(bank)}</span>
              <span className={s.paymentCheck} aria-hidden="true">
                {value === option.code && <Check size={12} />}
              </span>
            </button>
          );
        })}
        {invoices.length > 0 && (
          <button
            type="button"
            aria-pressed={invoiceOn}
            data-bank="remote"
            onClick={() => !invoiceOn && onChange(invoices[0].code)}
          >
            <span className={s.paymentMark} aria-hidden="true">
              <Landmark size={22} />
            </span>
            <span className={s.paymentName}>
              {tr("Удалённая оплата")}
              <small>{invoices.map((o) => bankName(remoteBank(o.code))).join(" · ")}</small>
            </span>
            <span className={s.paymentCheck} aria-hidden="true">
              {invoiceOn && <Check size={12} />}
            </span>
          </button>
        )}
      </div>
      {invoiceOn && (
        <div className={s.bankChoice} role="group" aria-label={tr("Банк для счёта")}>
          <span>{tr("Банк для счёта")}</span>
          <div>
            {invoices.map((option) => {
              const bank = remoteBank(option.code);
              const logo = logoOf(option, bank);
              return (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={value === option.code}
                  data-bank={bank}
                  onClick={() => onChange(option.code)}
                >
                  <span className={s.paymentMark} aria-hidden="true">
                    {logo ? (
                      <img src={logo} alt="" width={28} height={28} />
                    ) : (
                      <Landmark size={16} />
                    )}
                  </span>
                  {bankName(bank)}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {help && <p className={s.paymentHint}>{tr(help, { bank: bankName(remoteBank(value)) })}</p>}
    </div>
  );
}
