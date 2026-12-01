import type { Venue } from "../../../types/public-api";
import { wallInput } from "../../../utils/order";
import { daySlots, hasSchedule, preferredSlot } from "../../../utils/slots";

/** Earliest arrival from now. */
export const BOOKING_LEAD_MS = 60 * 60000;
const DAYS = 7;

type Schedule = Venue["opening_hours"];

/** Arrival slots for one day: every 15 minutes (as pickup), the last one an hour before closing. */
export const arrivalSlots = (schedule: Schedule, zone: string, day: string, nowMs: number) =>
  daySlots(schedule, day, {
    step: 15,
    beforeClose: 60,
    earliest: wallInput(nowMs + BOOKING_LEAD_MS, zone),
  });

/** The next 7 days in the venue zone with their slots; null when the venue has no schedule. */
export function arrivalDays(schedule: Schedule, zone: string, nowMs: number) {
  const days = Array.from({ length: DAYS }, (_, i) =>
    wallInput(nowMs + i * 86400000, zone).slice(0, 10),
  );
  const slots = hasSchedule(schedule)
    ? Object.fromEntries(days.map((day) => [day, arrivalSlots(schedule, zone, day, nowMs)]))
    : null;
  return { days, slots };
}

/** First available arrival, or "now + lead" when there is no schedule. */
export function firstArrival(schedule: Schedule, zone: string, nowMs = Date.now()) {
  const { days, slots } = arrivalDays(schedule, zone, nowMs);
  if (slots)
    for (const day of days)
      if (slots[day][0]) return day === days[0] ? slots[day][0] : preferredSlot(slots[day]);
  return wallInput(nowMs + BOOKING_LEAD_MS, zone);
}
