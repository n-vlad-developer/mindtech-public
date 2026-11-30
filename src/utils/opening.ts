import type { Venue } from "../types/public-api";
export function openingStatus(
  schedule: Venue["opening_hours"],
  timezone: string | undefined,
  now: number,
) {
  if (!schedule?.length || !timezone) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const part = (key: string) => parts.find((p) => p.type === key)?.value || "";
    const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(part("weekday"));
    const minute = Number(part("hour")) * 60 + Number(part("minute"));
    const time = (v: string) =>
      /^\d{2}:\d{2}/.test(v) ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : NaN;
    let remaining = 0;
    for (const shift of schedule) {
      if (shift.closed) continue;
      const start = time(shift.opens),
        end = time(shift.closes);
      if (!Number.isFinite(start + end) || start === end) continue;
      const overnight = end < start;
      if (shift.weekday === day && minute >= start && (overnight || minute < end))
        remaining = Math.max(remaining, (overnight ? 1440 + end : end) - minute);
      if (overnight && (shift.weekday + 1) % 7 === day && minute < end)
        remaining = Math.max(remaining, end - minute);
    }
    const today = schedule.find((s) => s.weekday === day);
    if (!remaining && (!today || (!today.closed && time(today.opens) === time(today.closes))))
      return null;
    return { closed: remaining === 0, remaining };
  } catch {
    return null;
  }
}
