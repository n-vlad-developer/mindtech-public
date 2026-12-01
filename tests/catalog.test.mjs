import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

// No HMR socket: tests only load modules, and the port may be taken by a running dev server.
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  logLevel: "warn",
});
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

test("fetchAllPages follows next_offset and rejects a repeated offset", async () => {
  const { fetchAllPages } = await server.ssrLoadModule("/src/services/paginate.ts");
  const pages = {
    0: { items: [1, 2], next_offset: 2, live_ticket: "a" },
    2: { items: [3], next_offset: null, live_ticket: "b" },
  };
  globalThis.fetch = async (url) => {
    const offset = Number(new URL(url, "http://x").searchParams.get("offset"));
    return Response.json(pages[offset]);
  };
  const { items, last } = await fetchAllPages((o) => `/api/list/?offset=${o}`, "items");
  assert.deepEqual(items, [1, 2, 3]);
  assert.equal(last.live_ticket, "b");

  globalThis.fetch = async () => Response.json({ items: [1], next_offset: 0 });
  await assert.rejects(
    fetchAllPages((o) => `/api/loop/?offset=${o}`, "items"),
    /pagination/,
  );
});

test("a 429 blocks only requests of the same group", async () => {
  const api = await server.ssrLoadModule("/src/services/api.ts");
  assert.equal(api.rateGroup("/api/guest/public/?limit=48&offset=0"), "catalog");
  assert.equal(api.rateGroup("/api/guest/public/myata/items/?q=tea&lang=ru"), "search");
  assert.equal(api.rateGroup("/api/guest/public/myata/menu/?menu_id=1"), "menu");
  assert.equal(api.rateGroup("/api/guest/public/myata/pickup/current/", "POST"), "status");
  assert.equal(api.rateGroup("/api/guest/public/myata/pickup/", "POST"), "operations");

  globalThis.fetch = async (url) =>
    String(url).includes("q=")
      ? new Response("{}", { status: 429, headers: { "Retry-After": "30" } })
      : Response.json({ ok: true });
  await assert.rejects(api.request("/api/guest/public/a/items/?q=x"), (e) => e.status === 429);
  await assert.rejects(api.request("/api/guest/public/a/items/?q=y"), (e) => e.retryAfter > 0);
  assert.deepEqual(await api.post("/api/guest/public/a/pickup/", {}), { ok: true });
  assert.deepEqual(await api.request("/api/guest/public/?limit=48&offset=0"), { ok: true });
});

test("every interface string has non-empty kk, en and zh translations", async () => {
  const { strings } = await server.ssrLoadModule("/src/i18n/strings.ts");
  const missing = Object.entries(strings).filter(
    ([, row]) => row.length !== 3 || row.some((text) => !text.trim()),
  );
  assert.deepEqual(missing, []);
  // Every translation keeps the same {placeholders} as the Russian text.
  const names = (text) =>
    [...text.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1])
      .sort()
      .join();
  const broken = Object.entries(strings).filter(([key, row]) =>
    row.some((text) => names(text) !== names(key)),
  );
  assert.deepEqual(broken, []);
});

test("placeholders and plural forms", async () => {
  const { translate, translatePlural } = await server.ssrLoadModule("/src/i18n/strings.ts");
  assert.equal(translate("В корзине: {n}", "ru", { n: 3 }), "В корзине: 3");
  assert.equal(translate("В корзине: {n}", "en", { n: 3 }), "In cart: 3");
  assert.equal(
    translate("Ваша корзина в «{venue}»", "kk", { venue: "Мята" }),
    "«Мята» мекемесіндегі себетіңіз",
  );
  assert.equal(translate("Корзина", "ru"), "Корзина");
  assert.deepEqual(
    [1, 2, 5, 21, 0].map((n) => translatePlural("venues", n, "ru")),
    ["1 заведение", "2 заведения", "5 заведений", "21 заведение", "0 заведений"],
  );
  assert.deepEqual(
    [1, 2].map((n) => translatePlural("venues", n, "en")),
    ["1 place", "2 places"],
  );
  assert.equal(translatePlural("venues", 7, "kk"), "7 мекеме");
  assert.equal(translatePlural("venues", 7, "zh"), "7 家店铺");
});
