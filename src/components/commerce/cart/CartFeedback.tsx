import { Check, ShoppingBag } from "lucide-react";
import { useMoney } from "../../../i18n/commerce";
import { useText } from "../../../i18n/runtime";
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
  const tr = useText();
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

/** "Added: …" message; the live region stays mounted so screen readers announce changes. */
export function AddedToast({ toast }: { toast: { id: number; text: string } | null }) {
  return (
    <div className={s.toast} role="status" aria-live="polite" data-shown={Boolean(toast)}>
      {toast && (
        <span key={toast.id}>
          <Check size={16} aria-hidden="true" />
          {toast.text}
        </span>
      )}
    </div>
  );
}
