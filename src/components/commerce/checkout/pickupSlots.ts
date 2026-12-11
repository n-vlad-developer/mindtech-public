import type { Bootstrap, PickupOptions } from "../../../types/public-api";
import { wallInput } from "../../../utils/order";
import { addDays, daySlots, hasSchedule } from "../../../utils/slots";

/**
 * Pickup settings of the venue (dashboard → venue settings): preparation time, slot step and
 * how many days after today can be chosen ("0 days ahead" means today only). The live backend
 * does not send them yet, so missing or odd values fall back to the old fixed behaviour.
 */
export function pickupSettings(
  pickup: Pick<PickupOptions, "min_lead_minutes" | "slot_minutes" | "days_ahead">,
) {
  const whole = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
      ? value
      : fallback;
  return {
    leadMinutes: whole(pickup.min_lead_minutes, 0, 24 * 60, 30),
    slotMinutes: whole(pickup.slot_minutes, 5, 240, 15),
    daysAhead: whole(pickup.days_ahead, 0, 30, 1),
  };
}

/** Earliest pickup time as a venue wall clock value ("YYYY-MM-DDTHH:mm"). */
export const earliestPickup = (data: Bootstrap, nowMs: number) =>
  wallInput(nowMs + pickupSettings(data.pickup).leadMinutes * 60000, data.pickup.timezone);

/** Today and the next `days_ahead` days in the venue zone with their slots; null without a schedule. */
export function pickupSlotDays(data: Bootstrap, nowMs: number) {
  const zone = data.pickup.timezone;
  const schedule = data.venue.opening_hours;
  if (!hasSchedule(schedule)) return null;
  const { slotMinutes, daysAhead } = pickupSettings(data.pickup);
  const today = wallInput(nowMs, zone).slice(0, 10);
  const earliest = earliestPickup(data, nowMs);
  return Array.from({ length: daysAhead + 1 }, (_, offset) => {
    const date = addDays(today, offset);
    return {
      date,
      slots: daySlots(schedule, date, { step: slotMinutes, beforeClose: 15, earliest }),
    };
  });
}
