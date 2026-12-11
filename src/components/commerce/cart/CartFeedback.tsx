import { ShoppingBag } from "lucide-react";
import { useMoney } from "../../../i18n/money";
import { useT } from "../../../i18n/strings";
import s from "../Commerce.module.css";

/** Floating cart button on phones (the header cart is hidden there). */
export function MobileCartButton({
  count,
  subtotal,
  discount,
  total,
  currency,
  onClick,
}: {
  count: number;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  onClick: () => void;
}) {
  const tr = useT();
  const money = useMoney();
  return (
    <button className={s.mobileCart} onClick={onClick}>
      <span>
        <ShoppingBag size={20} />
        {tr("Корзина")}{" "}
        <b key={count} className={s.bump}>
          {count}
        </b>
      </span>
      <strong>
        {discount > 0 && <s>{money(subtotal, currency)}</s>}
        {money(total, currency)}
      </strong>
    </button>
  );
}
