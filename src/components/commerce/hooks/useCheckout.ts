import type { TextKey } from "../../../i18n/strings";
import { useRef, useState, type FormEvent } from "react";
import type { Locale } from "../../../i18n/locales";
import { ApiError } from "../../../services/api";
import { getBootstrap, getMenu, getModifiers } from "../../../services/menu.service";
import { createOperation, ensureOwner, readOwner } from "../../../services/operations";
import { getCurrentPickup } from "../../../services/orders.service";
import type { Bootstrap, CartLine, Modifier, PickupOrder } from "../../../types/public-api";
import { checkoutPayments, paymentFields } from "../../../utils/payment";
import {
  lineCents,
  modifierValid,
  pickupTerminal,
  validPhone,
  zonedISO,
} from "../../../utils/order";
import { preferredSlot } from "../../../utils/slots";
import { CHANGED, errorText } from "../checkout/errors";
import { earliestPickup, pickupSlotDays } from "../checkout/pickupSlots";

interface CheckoutDeps {
  slug: string;
  locale: Locale;
  boot: Bootstrap | null;
  setBoot: (boot: Bootstrap) => void;
  lines: CartLine[];
  setLines: (lines: CartLine[]) => void;
  /** Reload bootstrap and menu (after a 409). */
  reload: () => void;
  /** An order exists now (created, or an unfinished one found): show it. */
  onOrder: (order: PickupOrder, created: boolean) => void;
}

/**
 * Pickup checkout: re-checks the cart against the server, collects the time, payment and
 * contacts, and creates the order idempotently (owner key + current/ lookup).
 */
export function useCheckout({
  slug,
  locale,
  boot,
  setBoot,
  lines,
  setLines,
  reload,
  onOrder,
}: CheckoutDeps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [notice, setNotice] = useState<TextKey | "">("");
  const [comment, setComment] = useState("");
  const [payment, setPayment] = useState("");
  const [time, setTime] = useState("");
  const [pickupDay, setPickupDay] = useState(0);

  /**
   * Fresh bootstrap, menus and modifiers for every cart line. Unavailable dishes and
   * modifiers are dropped; `changed` reports any difference the guest has to review.
   */
  async function reconcile(): Promise<{ data: Bootstrap; lines: CartLine[]; changed: boolean }> {
    const data = await getBootstrap(slug, locale);
    setBoot(data);
    if (data.mode !== "pickup" || !data.pickup.available) throw new ApiError(409, null);
    const menuIds = [...new Set(lines.map((l) => l.item.menu_id))];
    const pages = await Promise.all(menuIds.map((id) => getMenu(slug, id, locale)));
    const fresh = pages.flatMap((p) => p.items);
    const groups = new Map<number, Awaited<ReturnType<typeof getModifiers>>>();
    for (const id of new Set(
      lines.filter((l) => l.item.has_modifiers || l.modifiers.length).map((l) => l.item.id),
    ))
      groups.set(id, await getModifiers(slug, id, locale));
    let changed = Number(data.pickup.discount_percent) !== Number(boot?.pickup.discount_percent);
    const updated: CartLine[] = [];
    for (const line of lines) {
      const item = fresh.find((i) => i.id === line.item.id);
      if (!item?.is_available) {
        changed = true;
        continue;
      }
      let group = groups.get(item.id);
      if (item.has_modifiers && !group) {
        group = await getModifiers(slug, item.id, locale);
        groups.set(item.id, group);
      }
      const available = group?.modifier_groups.flatMap((g) => g.items) || [];
      const modifiers = line.modifiers
        .map((m) => {
          const f = available.find((a) => a.id === m.id && a.is_available);
          return f ? { ...f, qty: m.qty } : null;
        })
        .filter((m): m is Modifier & { qty: number } => m !== null);
      if (
        modifiers.length !== line.modifiers.length ||
        !modifierValid(
          group?.modifier_groups || [],
          Object.fromEntries(modifiers.map((m) => [m.id, m.qty])),
        )
      ) {
        changed = true;
        continue;
      }
      const next = { ...line, item, modifiers };
      if (lineCents(next) !== lineCents(line) || item.currency !== line.item.currency)
        changed = true;
      updated.push(next);
    }
    setLines(updated);
    return { data, lines: updated, changed };
  }

  async function start() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const r = await reconcile();
      if (r.changed) {
        setNotice(CHANGED);
        return;
      }
      if (!r.lines.length) return;
      const payments = checkoutPayments(r.data.pickup);
      if (!payments.length) {
        setNotice("Сейчас заведение не принимает оплату онлайн");
        return;
      }
      // Keep the guest's choice when they come back to the form; otherwise the first option.
      setPayment((chosen) => (payments.some((m) => m.code === chosen) ? chosen : payments[0].code));
      const days = pickupSlotDays(r.data, Date.now());
      if (days) {
        const firstDay = days.findIndex((d) => d.slots.length > 0);
        setPickupDay(Math.max(0, firstDay));
        // Today: the soonest time ("as soon as possible"); tomorrow: from the morning.
        setTime(firstDay > 0 ? preferredSlot(days[firstDay].slots) : (days[0].slots[0] ?? ""));
      } else setTime(earliestPickup(r.data, Date.now()));
      setOpen(true);
    } catch (e) {
      setNotice(errorText(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = new FormData(event.currentTarget);
    if (!validPhone(String(form.get("phone")))) {
      setNotice("Проверьте номер телефона");
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      // An unfinished order is shown instead of creating a second one.
      let freshOwner = false;
      const existing = readOwner(slug, "pickup");
      if (existing) {
        const current = await getCurrentPickup(slug, existing);
        if (!("missing" in current)) {
          if (!pickupTerminal(current.status)) {
            onOrder(current, false);
            return;
          }
          freshOwner = true;
        }
      }
      const r = await reconcile();
      if (r.changed || !r.lines.length) {
        setOpen(false);
        setNotice(CHANGED);
        return;
      }
      const pickup_at = zonedISO(time, r.data.pickup.timezone);
      if (Date.parse(pickup_at) <= Date.now()) {
        setNotice("Выберите будущее время");
        return;
      }
      if (!checkoutPayments(r.data.pickup).some((m) => m.code === payment))
        throw new ApiError(409, null);
      const owner = ensureOwner(slug, "pickup", freshOwner);
      const data = await createOperation<PickupOrder>(slug, "pickup", owner, {
        name: String(form.get("name")).trim(),
        phone: String(form.get("phone")).trim(),
        pickup_at,
        // kaspi_qr / halyk_qr as they are; an invoice as payment_method "remote" + payment_bank.
        ...paymentFields(payment),
        expected_discount_percent: String(r.data.pickup.discount_percent),
        comment,
        items: r.lines.map((l) => ({
          item_id: l.item.id,
          qty: l.qty,
          comment: l.comment,
          modifiers: l.modifiers.map((m) => ({ id: m.id, qty: m.qty })),
        })),
      });
      setLines([]);
      setComment("");
      onOrder(data, true);
    } catch (e) {
      setNotice(errorText(e));
      if (e instanceof ApiError && e.status === 409) reload();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return {
    open,
    setOpen,
    busy,
    notice,
    setNotice,
    comment,
    setComment,
    payment,
    setPayment,
    time,
    setTime,
    pickupDay,
    setPickupDay,
    start,
    submit,
  };
}

export type Checkout = ReturnType<typeof useCheckout>;
