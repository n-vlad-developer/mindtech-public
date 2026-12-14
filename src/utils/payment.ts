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

/** The pickup payments the site offers (public menu contract); anything else is ignored. */
export const PICKUP_PAYMENTS = new Set(["kaspi_qr", "halyk_qr", "remote_kaspi", "remote_halyk"]);

/**
 * What a guest can pay a new order with: pickup.payment_methods filtered to the four known
 * codes, and nothing while pickup is not available. kaspi_qr / halyk_qr are payment links
 * (shown separately); remote_kaspi / remote_halyk an invoice the venue issues in the bank app.
 * `online` does not decide visibility.
 */
export function checkoutPayments(
  pickup: Pick<PickupOptions, "available" | "payment_methods">,
): PaymentOption[] {
  if (pickup.available !== true) return [];
  return paymentOptions(pickup.payment_methods).filter((o) => PICKUP_PAYMENTS.has(o.code));
}

/** The bank of a remote invoice ("remote_kaspi" → "kaspi"); "" for any other code. */
export const remoteBank = (code: string) =>
  /^remote_[a-z0-9]+$/i.test(code) ? code.slice("remote_".length).toLowerCase() : "";

/** Bank name for the guest: Kaspi, Halyk, otherwise the code capitalised. */
export const bankName = (bank: string) =>
  bank === "kaspi"
    ? "Kaspi"
    : bank === "halyk"
      ? "Halyk"
      : bank.charAt(0).toUpperCase() + bank.slice(1);

/** A payment link by its bank: "Kaspi Рестораны", "Halyk Рестораны" (the banks' products). */
export const qrName = (bank: string) => `${bankName(bank)} Рестораны`;

/** How an existing order is paid, from current/status (older orders: card or cash). */
export function orderPayment(order: PickupOrder) {
  const code = order.payment_method_code || order.payment_method || "";
  const bank = (order.payment_bank || remoteBank(code)).toLowerCase();
  const remote = code === "remote" || Boolean(remoteBank(code));
  return { code, bank, remote };
}

/**
 * The payment link of an order: only for a link method, once the venue has it ready
 * (payment_ready is not false) and only over HTTPS. Never for a remote invoice.
 */
export function paymentLink(order: PickupOrder): string {
  if (orderPayment(order).remote || order.payment_ready === false) return "";
  try {
    const url = new URL(order.payment_url || "");
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
