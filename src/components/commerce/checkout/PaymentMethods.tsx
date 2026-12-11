import { Banknote, Check, CreditCard, Landmark } from "lucide-react";
import halykLogo from "../../../assets/logos/halyk.svg";
import kaspiLogo from "../../../assets/logos/kaspi.svg";
import { useT } from "../../../i18n/strings";
import { mediaUrl } from "../../../services/api";
import type { RawPaymentMethod } from "../../../types/public-api";
import { paymentOptions, type PaymentOption } from "../../../utils/payment";
import s from "../Commerce.module.css";

/**
 * Kaspi and Halyk are recognised by code and get their own logos; other methods use the
 * backend's label and logo (backend task B11) when it sends them.
 */
function describe({ code, label, logo }: PaymentOption) {
  const name = code.toLowerCase();
  const own = logo ? mediaUrl(logo) || null : null;
  if (name.includes("kaspi"))
    return { bank: "kaspi", label: label ?? "Kaspi", logo: own ?? kaspiLogo } as const;
  if (name.includes("halyk"))
    return { bank: "halyk", label: label ?? "Halyk", logo: own ?? halykLogo } as const;
  return { bank: code, label, logo: own } as const;
}

export function PaymentMethods({
  methods,
  value,
  onChange,
}: {
  methods: readonly RawPaymentMethod[];
  value: string;
  onChange: (code: string) => void;
}) {
  const tr = useT();
  return (
    <div className={s.paymentGroup} role="group" aria-label={tr("Способ оплаты")}>
      <strong>{tr("Способ оплаты")}</strong>
      <div>
        {paymentOptions(methods).map((option) => {
          const { code } = option;
          const { bank, label, logo } = describe(option);
          const Icon = code === "cash" ? Banknote : code === "card" ? CreditCard : Landmark;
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
      </div>
    </div>
  );
}
