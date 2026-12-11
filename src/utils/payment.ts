import type { RawPaymentMethod } from "../types/public-api";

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
