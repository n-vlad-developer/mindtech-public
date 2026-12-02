import { Banknote, Check, CreditCard, Landmark } from "lucide-react";
import halykLogo from "../../../assets/logos/halyk.svg";
import kaspiLogo from "../../../assets/logos/kaspi.svg";
import { useT } from "../../../i18n/strings";
import s from "../Commerce.module.css";

/**
 * Payment method codes come as free strings for now (backend task B11 will add labels and
 * logos); Kaspi and Halyk are recognised by name.
 */
function describe(code: string) {
  const name = code.toLowerCase();
  if (name.includes("kaspi")) return { bank: "kaspi", label: "Kaspi", logo: kaspiLogo } as const;
  if (name.includes("halyk")) return { bank: "halyk", label: "Halyk", logo: halykLogo } as const;
  return { bank: code, label: null, logo: null } as const;
}

export function PaymentMethods({
  methods,
  value,
  onChange,
}: {
  methods: string[];
  value: string;
  onChange: (code: string) => void;
}) {
  const tr = useT();
  return (
    <div className={s.paymentGroup} role="group" aria-label={tr("Способ оплаты")}>
      <strong>{tr("Способ оплаты")}</strong>
      <div>
        {methods.map((code) => {
          const { bank, label, logo } = describe(code);
          const Icon = code === "cash" ? Banknote : code === "card" ? CreditCard : Landmark;
          const name =
            label ??
            (code === "card"
              ? tr("Картой при получении")
              : code === "cash"
                ? tr("Наличными при получении")
                : code);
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
