import type { CartLine, ModifierGroup, PickupOrder } from "../types/public-api";

export function cents(value: string | number): number {
  const match = String(value).match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) throw new Error("Invalid money");
  const result = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  if (!Number.isSafeInteger(result)) throw new Error("Invalid money");
  return result;
}
export function lineCents(line: CartLine): number {
  return (
    (cents(line.item.price) + line.modifiers.reduce((n, m) => n + cents(m.price) * m.qty, 0)) *
    line.qty
  );
}
export function totals(lines: CartLine[], percent: number | string) {
  const subtotal = lines.reduce((n, l) => n + lineCents(l), 0);
  const discount = Number((BigInt(subtotal) * BigInt(cents(percent)) + 5000n) / 10000n);
  return { subtotal, discount, total: subtotal - discount };
}
export function modifierValid(groups: ModifierGroup[], selected: Record<string, number>): boolean {
  const chosen = Object.entries(selected).filter(([, qty]) => qty !== 0);
  if (
    chosen.length > 100 ||
    chosen.some(
      ([id, qty]) =>
        !Number.isInteger(qty) ||
        qty < 1 ||
        qty > 99 ||
        !groups.some((g) => g.items.some((m) => String(m.id) === id && m.is_available)),
    )
  )
    return false;
  return groups.every((g) => {
    const count = g.items.reduce((n, m) => n + (selected[m.id] || 0), 0);
    return (
      count >= Math.max(g.min_select, g.required ? 1 : 0) &&
      (!g.max_select || count <= g.max_select) &&
      g.items.every(
        (m) => !selected[m.id] || (m.is_available && selected[m.id] >= 1 && selected[m.id] <= 99),
      )
    );
  });
}
export function newOwnerKey(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
/**
 * Pickup cancel rule (product decision, applied by the backend in can_cancel): more than
 * 24 hours before pickup any open order can be cancelled, accepted ones included; closer
 * than that it is being prepared for the day, so only one the venue has not accepted yet.
 */
export const ACCEPTED_CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;
export const pickupCancellable = (order: PickupOrder) =>
  !pickupTerminal(order.status) && order.can_cancel === true;
/** An accepted order the 24-hour rule keeps: the panel says why there is no cancel button. */
export const pickupTooLateToCancel = (order: PickupOrder, now: number) =>
  order.status === "accepted" &&
  !pickupCancellable(order) &&
  Date.parse(order.pickup_at) - now <= ACCEPTED_CANCEL_WINDOW_MS;
export const pickupTerminal = (status: string) => ["collected", "cancelled"].includes(status);
export const reservationTerminal = (status: string) =>
  ["completed", "declined", "cancelled"].includes(status);
/** Interpret a wall-clock input in the venue's IANA zone, not the device zone. */
export function zonedISO(value: string, timeZone: string): string {
  const base = Date.parse(`${value}:00Z`);
  if (!Number.isFinite(base)) throw new Error("Invalid date");
  let instant = base;
  const format = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(format.formatToParts(instant).map((p) => [p.type, p.value]));
    const wall = Date.UTC(
      +parts.year,
      +parts.month - 1,
      +parts.day,
      +parts.hour,
      +parts.minute,
      +parts.second,
    );
    instant += base - wall;
  }
  const result = new Date(instant).toISOString();
  if (wallInput(instant, timeZone) !== value) throw new Error("Invalid local time");
  return result;
}
export function wallInput(date: number, timeZone: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("sv-SE", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export function safeLink(value: string | null | undefined): string | undefined {
  try {
    const u = new URL(value || "");
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

export function validPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

/** Arrival-only reservation contract, shared by availability and creation. */
export function arrivalRequest(start: string, timeZone: string, now = Date.now()) {
  const starts_at = zonedISO(start, timeZone);
  if (Date.parse(starts_at) <= now) throw new Error("future");
  return { starts_at };
}
