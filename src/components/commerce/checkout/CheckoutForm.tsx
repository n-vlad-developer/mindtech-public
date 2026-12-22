import { ArrowLeft, ShoppingBag } from "lucide-react";
import { useT } from "../../../i18n/strings";
import type { Bootstrap } from "../../../types/public-api";
import { checkoutPayments } from "../../../utils/payment";
import { Consent, ContactFields } from "../CheckoutFields";
import type { Checkout } from "../hooks/useCheckout";
import { PaymentMethods } from "./PaymentMethods";
import { PickupTimeField } from "./PickupTimeField";
import s from "../Commerce.module.css";

/** Pickup details step of the cart dialog; submitted by the "Place order" button in the footer. */
export function CheckoutForm({ boot, checkout }: { boot: Bootstrap; checkout: Checkout }) {
  const tr = useT();
  return (
    <>
      <button className={s.back} disabled={checkout.busy} onClick={() => checkout.setOpen(false)}>
        <ArrowLeft size={16} />
        {tr("Назад к корзине")}
      </button>
      <div className={s.pickupBox}>
        <ShoppingBag />
        <div>
          <h3>{boot.venue.name}</h3>
          <p>{boot.venue.address}</p>
          <p>{tr("Только самовывоз")}</p>
        </div>
      </div>
      <form id="checkout" className={s.form} onSubmit={checkout.submit}>
        <fieldset disabled={checkout.busy}>
          <ContactFields />
          <PickupTimeField
            boot={boot}
            serverDays={checkout.slotDays}
            value={checkout.time}
            onChange={checkout.setTime}
            day={checkout.pickupDay}
            onDayChange={checkout.setPickupDay}
          />
          <PaymentMethods
            options={checkoutPayments(boot.pickup)}
            value={checkout.payment}
            onChange={checkout.setPayment}
          />
          <Consent checked={checkout.agreed} onChange={checkout.setAgreed} />
        </fieldset>
      </form>
    </>
  );
}
