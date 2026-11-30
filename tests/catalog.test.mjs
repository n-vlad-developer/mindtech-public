import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
after(() => server.close());
const slots = await server.ssrLoadModule("/src/utils/slots.ts");
const filters = await server.ssrLoadModule("/src/utils/catalogFilters.ts");

// 2026-11-27 is a Friday: weekday 4 with Monday = 0, as in opening_hours.
const FRI = "2026-11-27";
const SAT = "2026-11-28";

test("dates and weekdays use the opening_hours numbering", () => {
  assert.equal(slots.weekdayOf(FRI), 4);
  assert.equal(slots.weekdayOf("2026-11-30"), 0);
  assert.equal(slots.addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(slots.addDays(SAT, -1), FRI);
});

test("slots stay inside opening hours and after the earliest time", () => {
  const schedule = [{ weekday: 4, closed: false, opens: "10:00:00", closes: "12:00:00" }];
  const options = { step: 30, beforeClose: 30, earliest: `${FRI}T00:00` };
  assert.deepEqual(slots.daySlots(schedule, FRI, options), [
    `${FRI}T10:00`,
    `${FRI}T10:30`,
    `${FRI}T11:00`,
    `${FRI}T11:30`,
  ]);
  assert.deepEqual(slots.daySlots(schedule, FRI, { ...options, earliest: `${FRI}T10:40` }), [
    `${FRI}T11:00`,
    `${FRI}T11:30`,
  ]);
  assert.deepEqual(slots.daySlots(schedule, SAT, options), []);
  assert.deepEqual(slots.daySlots([], FRI, options), []);
});

test("a shift past midnight continues on the next calendar day", () => {
  const schedule = [{ weekday: 4, closed: false, opens: "22:00", closes: "02:00" }];
  const options = { step: 60, beforeClose: 60, earliest: "2000-01-01T00:00" };
  assert.deepEqual(slots.daySlots(schedule, FRI, options), [`${FRI}T22:00`, `${FRI}T23:00`]);
  assert.deepEqual(slots.daySlots(schedule, SAT, options), [`${SAT}T00:00`, `${SAT}T01:00`]);
});

test("closed days and equal bounds give no slots", () => {
  const options = { step: 30, beforeClose: 30, earliest: "2000-01-01T00:00" };
  const closed = [{ weekday: 4, closed: true, opens: "10:00", closes: "22:00" }];
  const equal = [{ weekday: 4, closed: false, opens: "10:00", closes: "10:00" }];
  assert.deepEqual(slots.daySlots(closed, FRI, options), []);
  assert.deepEqual(slots.daySlots(equal, FRI, options), []);
  assert.equal(slots.hasSchedule(closed), false);
  assert.equal(slots.hasSchedule(equal), false);
  assert.equal(slots.hasSchedule(undefined), false);
});

const venue = (id, extra) => ({
  id,
  slug: id,
  name: id,
  city: "Караганда",
  menuUrl: `/${id}/`,
  pickupAvailable: false,
  ...extra,
});

test("catalog filters combine pickup, discount and open now", () => {
  const now = Date.parse("2026-11-27T12:00:00+05:00"); // Friday noon in Almaty
  const open = [{ weekday: 4, closed: false, opens: "10:00", closes: "22:00" }];
  const list = [
    venue("a", { pickupAvailable: true, promotion: { discountPercent: 10 } }),
    venue("b", { pickupAvailable: true }),
    venue("c", { schedule: open, timezone: "Asia/Almaty" }),
    venue("d"),
  ];
  const ids = (f) => filters.filterRestaurants(list, f, now).map((v) => v.id);
  assert.deepEqual(ids(filters.NO_FILTERS), ["a", "b", "c", "d"]);
  assert.deepEqual(ids({ ...filters.NO_FILTERS, pickup: true }), ["a", "b"]);
  assert.deepEqual(ids({ ...filters.NO_FILTERS, discount: true }), ["a"]);
  assert.deepEqual(ids({ ...filters.NO_FILTERS, open: true }), ["c"]);
  assert.equal(filters.maxDiscount(list), 10);
});

test("filters round-trip through the query string and keep other params", () => {
  const f = filters.filtersFromSearch("?lang=en&pickup=1&open=0");
  assert.deepEqual(f, { pickup: true, open: false, discount: false });
  assert.equal(
    filters.filtersToSearch("?lang=en&pickup=1", { pickup: false, open: true, discount: false }),
    "?lang=en&open=1",
  );
  assert.equal(filters.filtersToSearch("?pickup=1", filters.NO_FILTERS), "");
});
