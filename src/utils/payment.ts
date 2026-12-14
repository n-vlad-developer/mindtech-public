import type { PickupOptions, PickupOrder, RawPaymentMethod } from "../types/public-api";

export interface PaymentOption {
  code: string;
  /** Name from the backend; card and cash are named by the frontend in the guest's language. */
  label: string | null;
  /** Absolute or relative logo URL from the backend. */
  logo: string | null;
}

/**
 * pickup.payment_methods comes in two shapes: plain codes (["card", "cash"]) on the live
 * backend, and objects with code, label and logo after backend task B11 (test backend).
 * Anything without a usable code is dropped.
 */
export function paymentOptions(
  raw: readonly RawPaymentMethod[] | null | undefined,
): PaymentOption[] {
  if (!Array.isArray(raw)) return [];
  const options: PaymentOption[] = [];
  for (const entry of raw) {
    const option =
      typeof entry === "string"
        ? { code: entry, label: null, logo: null }
        : entry && typeof entry === "object" && typeof entry.code === "string"
          ? {
              code: entry.code,
              label: typeof entry.label === "string" && entry.label.trim() ? entry.label : null,
              logo: typeof entry.logo === "string" && entry.logo ? entry.logo : null,
            }
          : null;
    if (option?.code && !options.some((o) => o.code === option.code)) options.push(option);
  }
  return options;
}

/** Paid at the counter: not offered for new orders once the backend sends payment_options. */
const AT_PICKUP = new Set(["card", "cash"]);

/**
 * What a guest can pay a new order with. The current backend sends pickup.payment_options
 * (kaspi_qr, halyk_qr: a payment link; remote_kaspi, remote_halyk: an invoice in the bank
 * app). An older backend sends only payment_methods (card, cash), used as they are.
 */
export function checkoutPayments(
  pickup: Pick<PickupOptions, "payment_methods" | "payment_options">,
): PaymentOption[] {
  if (Array.isArray(pickup.payment_options))
    return paymentOptions(pickup.payment_options).filter((o) => !AT_PICKUP.has(o.code));
  return paymentOptions(pickup.payment_methods);
}

/** The bank of a remote invoice ("remote_kaspi" → "kaspi"); "" for any other code. */
export const remoteBank = (code: string) =>
  /^remote_[a-z0-9]+$/i.test(code) ? code.slice("remote_".length).toLowerCase() : "";

/** The payment fields of a new order: a remote invoice goes as method "remote" plus the bank. */
export function paymentFields(code: string) {
  const bank = remoteBank(code);
  return bank ? { payment_method: "remote", payment_bank: bank } : { payment_method: code };
}

/** Bank name for the guest: Kaspi, Halyk, otherwise the code capitalised. */
export const bankName = (bank: string) =>
  bank === "kaspi"
    ? "Kaspi"
    : bank === "halyk"
      ? "Halyk"
      : bank.charAt(0).toUpperCase() + bank.slice(1);

/** A payment-link method by its bank: Kaspi is "Kaspi Рестораны" (the product), others "<Bank> QR". */
export const qrName = (bank: string) =>
  bank === "kaspi" ? "Kaspi Рестораны" : `${bankName(bank)} QR`;

/** How an existing order is paid, from current/status (older orders: card or cash). */
export function orderPayment(order: PickupOrder) {
  const code = order.payment_method_code || order.payment_method || "";
  const bank = (order.payment_bank || remoteBank(code)).toLowerCase();
  const remote = code === "remote" || Boolean(remoteBank(code));
  return { code, bank, remote };
}
