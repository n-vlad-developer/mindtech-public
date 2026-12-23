/**
 * New Year theme season, Karaganda time: from 23 December 2026 to 14 January 2027 inclusive.
 * It switches on and off by itself; outside these dates its code is not even downloaded.
 */
export const FESTIVE_FROM = Date.parse("2026-12-23T00:00:00+05:00");
/** The first moment without the theme. */
export const FESTIVE_UNTIL = Date.parse("2027-01-15T00:00:00+05:00");

export const isFestive = (now: number) => now >= FESTIVE_FROM && now < FESTIVE_UNTIL;
