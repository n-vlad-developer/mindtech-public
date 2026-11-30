import type { Venue } from "../types/public-api";

type Schedule = NonNullable<Venue["opening_hours"]>;

/** Wall-clock values use the `datetime-local` format "YYYY-MM-DDTHH:mm" in the venue zone. */
const pad = (n: number) => String(n).padStart(2, "0");
const toMinutes = (v: string) =>
  /^\d{2}:\d{2}/.test(v) ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : NaN;

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday = 0 … Sunday = 6, the same numbering as `opening_hours[].weekday`. */
export const weekdayOf = (date: string) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;

function wall(date: string, minutes: number): string {
  const day = addDays(date, Math.floor(minutes / 1440));
  const m = minutes % 1440;
  return `${day}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export interface SlotOptions {
  /** Minutes between slots. */
  step: number;
  /** The last slot is at least this many minutes before closing. */
  beforeClose: number;
  /** Earliest allowed wall time (e.g. now + preparation time); earlier slots are dropped. */
  earliest: string;
}

/**
 * Slots on `date` (venue wall clock) during opening hours.
 * Handles shifts past midnight: a Friday 18:00–02:00 shift gives Saturday 00:00–01:45 slots.
 * The server still has the final say (backend task B3); this only avoids obviously closed times.
 */
export function daySlots(
  schedule: Schedule | undefined,
  date: string,
  { step, beforeClose, earliest }: SlotOptions,
): string[] {
  if (!schedule?.length) return [];
  const weekday = weekdayOf(date);
  const found = new Set<string>();
  const addRange = (base: string, start: number, end: number) => {
    for (let m = Math.ceil(start / step) * step; m <= end - beforeClose; m += step) {
      const value = wall(base, m);
      if (value.slice(0, 10) === date && value >= earliest) found.add(value);
    }
  };
  for (const shift of schedule) {
    if (shift.closed) continue;
    const start = toMinutes(shift.opens);
    let end = toMinutes(shift.closes);
    if (!Number.isFinite(start + end) || start === end) continue;
    const overnight = end < start;
    if (overnight) end += 1440;
    if (shift.weekday === weekday) addRange(date, start, end);
    if (overnight && shift.weekday === (weekday + 6) % 7) addRange(addDays(date, -1), start, end);
  }
  return [...found].sort();
}

/** Whether the schedule is usable for slots (non-empty, at least one open shift). */
export const hasSchedule = (schedule: Schedule | undefined) =>
  Boolean(schedule?.some((s) => !s.closed && toMinutes(s.opens) !== toMinutes(s.closes)));

/**
 * Default slot when a day is picked: the first one from the morning on, so a day does not
 * start at 00:00 just because the previous night's shift runs past midnight.
 */
export const preferredSlot = (slots: string[]) =>
  slots.find((slot) => slot.slice(11, 13) >= "06") ?? slots[0] ?? "";

/** Slots grouped by hour, in slot order ("00" of an overnight shift comes first). */
export function slotHours(slots: string[]) {
  const hours: { hour: string; slots: string[] }[] = [];
  for (const slot of slots) {
    const hour = slot.slice(11, 13);
    const last = hours.at(-1);
    if (last?.hour === hour) last.slots.push(slot);
    else hours.push({ hour, slots: [slot] });
  }
  return hours;
}
