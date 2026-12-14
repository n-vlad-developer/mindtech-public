import { Banknote, Check, CreditCard, Landmark, QrCode } from "lucide-react";
import { useT, type TextKey } from "../../../i18n/strings";
import { mediaUrl } from "../../../services/api";
import { bankName, qrName, remoteBank, type PaymentOption } from "../../../utils/payment";
import { BANK_LOGOS } from "./banks";
import s from "../Commerce.module.css";

/**
 * Kaspi and Halyk are recognised by code and get their own logos; other methods use the
 * backend's label and logo when it sends them.
 */
function describe({ code, label, logo }: PaymentOption) {
  const name = code.toLowerCase();
  const own = logo ? mediaUrl(logo) || null : null;
  const qr = name.endsWith("_qr");
  for (const bank of ["kaspi", "halyk"])
    if (name.includes(bank))
      return {
        bank,
        // Payment links carry our own name (Kaspi Рестораны), not the backend's "Kaspi QR".
        label: qr ? qrName(bank) : (label ?? bankName(bank)),
        logo: own ?? BANK_LOGOS[bank],
      };
  return { bank: code, label, logo: own };
}

/** What happens after the order, under the options: where the payment will come from. */
function hint(code: string): TextKey | "" {
  if (remoteBank(code))
    return "Заведение выставит счёт в приложение {bank} на ваш номер телефона. Оплатите его там.";
  if (code.toLowerCase().endsWith("_qr"))
    return "Ссылка на оплату появится в заказе, когда заведение её подготовит.";
  return "";
}

/**
 * Payment choice of the checkout. Payment links (Kaspi QR, Halyk QR) are one button each;
 * invoices in the bank app (remote_kaspi, remote_halyk) are one button, then the bank.
 * Card and cash only appear on an older backend that still offers them.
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
  const direct = options.filter((o) => !remoteBank(o.code));
  const remote = options.filter((o) => remoteBank(o.code));
  const remoteOn = remote.some((o) => o.code === value);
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
        {direct.map((option) => {
          const { code } = option;
          const { bank, label, logo } = describe(option);
          const Icon =
            code === "cash"
              ? Banknote
              : code === "card"
                ? CreditCard
                : code.endsWith("_qr")
                  ? QrCode
                  : Landmark;
          // Card and cash keep the frontend's wording, translated into the guest's language.
          const name =
            code === "card"
              ? tr("Картой при получении")
              : code === "cash"
                ? tr("Наличными при получении")
                : (label ?? code);
          return (
            <button
              key={code}
              type="button"
              aria-pressed={value === code}
              data-bank={bank}
              onClick={() => onChange(code)}
            >
              <span className={s.paymentMark} aria-hidden="true">
                {logo ? <img src={logo} alt="" width={40} height={40} /> : <Icon size={22} />}
              </span>
              <span className={s.paymentName}>{name}</span>
              <span className={s.paymentCheck} aria-hidden="true">
                {value === code && <Check size={12} />}
              </span>
            </button>
          );
        })}
        {remote.length > 0 && (
          <button
            type="button"
            aria-pressed={remoteOn}
            data-bank="remote"
            onClick={() => !remoteOn && onChange(remote[0].code)}
          >
            <span className={s.paymentMark} aria-hidden="true">
              <Landmark size={22} />
            </span>
            <span className={s.paymentName}>
              {tr("Счёт в приложение банка")}
              <small>{remote.map((o) => bankName(remoteBank(o.code))).join(" · ")}</small>
            </span>
            <span className={s.paymentCheck} aria-hidden="true">
              {remoteOn && <Check size={12} />}
            </span>
          </button>
        )}
      </div>
      {remoteOn && (
        <div className={s.bankChoice} role="group" aria-label={tr("Банк для счёта")}>
          <span>{tr("Банк для счёта")}</span>
          <div>
            {remote.map((option) => {
              const bank = remoteBank(option.code);
              const logo = option.logo ? mediaUrl(option.logo) : BANK_LOGOS[bank];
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
