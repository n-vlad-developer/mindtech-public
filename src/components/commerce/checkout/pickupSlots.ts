import type { Bootstrap } from "../../../types/public-api";
import { wallInput } from "../../../utils/order";
import { addDays, daySlots, hasSchedule } from "../../../utils/slots";

/** Earliest pickup is this far from now; the backend will provide it (task B3). */
export const PICKUP_LEAD_MS = 30 * 60000;

/** Today and tomorrow in the venue zone with 15-minute pickup slots; null without a schedule. */
export function pickupSlotDays(data: Bootstrap, nowMs: number) {
  const zone = data.pickup.timezone;
  const schedule = data.venue.opening_hours;
  if (!hasSchedule(schedule)) return null;
  const today = wallInput(nowMs, zone).slice(0, 10);
  const earliest = wallInput(nowMs + PICKUP_LEAD_MS, zone);
  return [0, 1].map((offset) => {
    const date = addDays(today, offset);
    return { date, slots: daySlots(schedule, date, { step: 15, beforeClose: 15, earliest }) };
  });
}
