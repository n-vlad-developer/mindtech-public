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
const routes = await server.ssrLoadModule("/src/app/routes.ts");
const { errorText, apiProblems, FAILED, CHANGED } = await server.ssrLoadModule(
  "/src/components/commerce/checkout/errors.ts",
);
const { ApiError } = await server.ssrLoadModule("/src/services/api.ts");
const { lineKey } = await server.ssrLoadModule("/src/components/commerce/hooks/useCart.ts");
const { pickupSlotDays } = await server.ssrLoadModule(
  "/src/components/commerce/checkout/pickupSlots.ts",
);
const slots = await server.ssrLoadModule("/src/utils/slots.ts");
const { firstArrival } = await server.ssrLoadModule("/src/components/commerce/booking/arrival.ts");

test("New Year theme: from 23 December to the end of 14 January, Karaganda time", async () => {
  const { isFestive } = await server.ssrLoadModule("/src/festive/season.ts");
  const on = (time) => isFestive(Date.parse(time));
  assert.equal(on("2026-12-22T23:59:59+05:00"), false);
  assert.equal(on("2026-12-23T00:00:00+05:00"), true);
  assert.equal(on("2027-01-14T23:59:59+05:00"), true);
  assert.equal(on("2027-01-15T00:00:00+05:00"), false);
});

test("routes: catalog, venue, panels, malformed URLs", () => {
  assert.deepEqual(routes.parsePath("/"), { slug: "", panel: null });
  assert.deepEqual(routes.parsePath("/myata/"), { slug: "myata", panel: null });
  assert.deepEqual(routes.parsePath("/myata/cart"), { slug: "myata", panel: "cart" });
  assert.deepEqual(routes.parsePath("/myata/booking/"), { slug: "myata", panel: "booking" });
  assert.deepEqual(routes.parsePath("/myata/unknown"), { slug: "myata", panel: null });
  assert.deepEqual(routes.parsePath("/%E0%A4%A/"), { slug: "", panel: null });
  assert.equal(routes.venuePath("мята", "order"), "/%D0%BC%D1%8F%D1%82%D0%B0/order");
  assert.equal(routes.venuePath("myata"), "/myata/");
});

test("checkout errors map to the right message", () => {
  assert.equal(errorText(new ApiError(409, {})), CHANGED);
  assert.equal(
    errorText(new ApiError(429, null, 30)),
    "Слишком много запросов. Подождите перед повтором.",
  );
  assert.equal(errorText(new ApiError(400, {})), "Проверьте поля и выбранные добавки.");
  assert.equal(
    errorText(new ApiError(409, { code: "payment_method_unavailable" })),
    "Этот способ оплаты сейчас недоступен. Выберите другой.",
  );
  assert.equal(
    errorText(new ApiError(409, { code: "pickup_disabled" })),
    "Сейчас заведение не принимает заказы на самовывоз",
  );
  assert.equal(
    apiProblems(
      new ApiError(400, {
        detail: "Проверьте заполнение полей.",
        fields: { phone: ["Неверный номер."], items: "Нет позиций.", name: [] },
      }),
    ),
    "Проверьте заполнение полей. Неверный номер. Нет позиций.",
  );
  assert.equal(apiProblems(new ApiError(400, null)), "");
  assert.equal(
    errorText(new Error("storage")),
    "Сохранение в браузере недоступно. Разрешите его для оформления.",
  );
  assert.equal(errorText(new TypeError("Failed to fetch")), FAILED);
  assert.equal(errorText(new ApiError(500, null)), FAILED);
});

test("cart line key ignores modifier order but not quantity or note", () => {
  const a = lineKey(
    1,
    [
      { id: 2, qty: 1 },
      { id: 3, qty: 2 },
    ],
    "",
  );
  assert.equal(
    a,
    lineKey(
      1,
      [
        { id: 2, qty: 1 },
        { id: 3, qty: 2 },
      ],
      "",
    ),
  );
  assert.notEqual(
    a,
    lineKey(
      1,
      [
        { id: 2, qty: 2 },
        { id: 3, qty: 2 },
      ],
      "",
    ),
  );
  assert.notEqual(
    a,
    lineKey(
      1,
      [
        { id: 2, qty: 1 },
        { id: 3, qty: 2 },
      ],
      "без лука",
    ),
  );
});

const boot = (hours) => ({
  pickup: { timezone: "Asia/Almaty" },
  venue: { timezone: "Asia/Almaty", opening_hours: hours },
});
const everyDay = (opens, closes) =>
  Array.from({ length: 7 }, (_, weekday) => ({ weekday, closed: false, opens, closes }));

test("pickup slots: today from now + 30 min, tomorrow from opening", () => {
  const now = Date.parse("2026-12-02T12:05:00+05:00");
  const [today, tomorrow] = pickupSlotDays(boot(everyDay("09:00", "22:00")), now);
  assert.equal(today.date, "2026-12-02");
  assert.equal(today.slots[0], "2026-12-02T12:45");
  assert.equal(today.slots.at(-1), "2026-12-02T21:45");
  assert.equal(tomorrow.slots[0], "2026-12-03T09:00");
  assert.equal(pickupSlotDays(boot([]), now), null);
});

test("pickup slots after closing: nothing left today", () => {
  const late = Date.parse("2026-12-02T21:50:00+05:00");
  const [today, tomorrow] = pickupSlotDays(boot(everyDay("09:00", "22:00")), late);
  assert.deepEqual(today.slots, []);
  assert.ok(tomorrow.slots.length > 0);
});

test("first booking arrival is an hour ahead, on the next open day", () => {
  const now = Date.parse("2026-12-02T12:10:00+05:00");
  assert.equal(firstArrival(everyDay("09:00", "23:00"), "Asia/Almaty", now), "2026-12-02T13:15");
  const late = Date.parse("2026-12-02T22:30:00+05:00");
  assert.equal(firstArrival(everyDay("09:00", "23:00"), "Asia/Almaty", late), "2026-12-03T09:00");
  // Without a schedule: now + 1 hour, as before.
  assert.equal(firstArrival([], "Asia/Almaty", now), "2026-12-02T13:10");
});

test("overnight shift: the next day starts from the morning, not at 00:00", () => {
  const late = Date.parse("2026-12-02T23:30:00+05:00");
  const [, tomorrow] = pickupSlotDays(boot(everyDay("10:00", "01:00")), late);
  assert.equal(tomorrow.slots[0], "2026-12-03T00:00");
  assert.equal(slots.preferredSlot(tomorrow.slots), "2026-12-03T10:00");
  assert.equal(firstArrival(everyDay("10:00", "02:00"), "Asia/Almaty", late), "2026-12-03T10:00");
  assert.equal(slots.preferredSlot([]), "");
});

test("time picker groups slots by hour", () => {
  const day = ["00:00", "00:30", "10:00", "10:15", "10:30", "11:00"].map((t) => "2026-12-03T" + t);
  assert.deepEqual(
    slots.slotHours(day).map((h) => [h.hour, h.slots.length]),
    [
      ["00", 2],
      ["10", 3],
      ["11", 1],
    ],
  );
  assert.deepEqual(slots.slotHours([]), []);
});

test("restaurant JSON-LD carries only provided fields", async () => {
  const { restaurantJsonLd } = await server.ssrLoadModule("/src/utils/structuredData.ts");
  const boot = {
    features: { reservations_enabled: true },
    venue: {
      name: "Мята Lounge",
      description: "",
      cuisine: "Европейская",
      address: "Проспект Нуркена Абдирова, 9",
      city: "Караганда",
      review_rating: { average: 4.4, count: 12, min_stars: 4, max_stars: 5 },
      opening_hours: [
        { weekday: 0, closed: false, opens: "09:00:00", closes: "01:00:00" },
        { weekday: 6, closed: true, opens: "09:00:00", closes: "01:00:00" },
      ],
    },
  };
  const ld = restaurantJsonLd(boot, "https://site/myata/", "");
  assert.equal(ld["@type"], "Restaurant");
  assert.equal(ld.url, "https://site/myata/");
  assert.equal(ld.servesCuisine, "Европейская");
  assert.equal(ld.address.addressLocality, "Караганда");
  assert.deepEqual(ld.aggregateRating, {
    "@type": "AggregateRating",
    ratingValue: 4.4,
    reviewCount: 12,
    bestRating: 5,
  });
  assert.deepEqual(ld.openingHoursSpecification, [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "https://schema.org/Monday",
      opens: "09:00",
      closes: "01:00",
    },
  ]);
  assert.equal("image" in ld, false);
  assert.equal("description" in ld, false);
  boot.venue.review_rating = { average: null, count: 0, min_stars: 4, max_stars: 5 };
  assert.equal("aggregateRating" in restaurantJsonLd(boot, "u", ""), false);
});

test("pickup slots follow the venue settings: lead time, step and days ahead", () => {
  const now = Date.parse("2026-12-02T12:05:00+05:00");
  const data = boot(everyDay("09:00", "22:00"));
  data.pickup = { ...data.pickup, min_lead_minutes: 20, slot_minutes: 30, days_ahead: 4 };
  const days = pickupSlotDays(data, now);
  assert.deepEqual(
    days.map((d) => d.date),
    ["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"],
  );
  assert.equal(days[0].slots[0], "2026-12-02T12:30"); // 12:05 + 20 min, next half hour
  assert.equal(days[1].slots[1], "2026-12-03T09:30");
  // "0 days ahead" is today only; nonsense values fall back to today + tomorrow, 15 min.
  data.pickup.days_ahead = 0;
  assert.equal(pickupSlotDays(data, now).length, 1);
  data.pickup = { timezone: "Asia/Almaty", days_ahead: -3, slot_minutes: 0, min_lead_minutes: "x" };
  const fallback = pickupSlotDays(data, now);
  assert.equal(fallback.length, 2);
  assert.equal(fallback[0].slots[0], "2026-12-02T12:45");
});
