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
const math = await server.ssrLoadModule("/src/utils/order.ts");
const operations = await server.ssrLoadModule("/src/services/operations.ts");
const { openingStatus } = await server.ssrLoadModule("/src/utils/opening.ts");
const { cuisineLabel } = await server.ssrLoadModule("/src/utils/cuisine.ts");
const { translateBackendText } = await server.ssrLoadModule("/src/i18n/backend-dictionary.ts");
const { venueCover } = await server.ssrLoadModule("/src/utils/venueCover.ts");
const phone = await server.ssrLoadModule("/src/utils/phone.ts");
const { searchRestaurants } = await server.ssrLoadModule("/src/utils/searchRestaurants.ts");
const payment = await server.ssrLoadModule("/src/utils/payment.ts");
const menu = await server.ssrLoadModule("/src/services/menu.service.ts");
const { paymentOptions } = payment;
const memory = new Map();
globalThis.localStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, v),
};
const line = (price, qty = 1, modifiers = []) => ({ item: { price }, qty, modifiers });

test("modifier prices multiply per portion and discount uses HALF_UP", () => {
  assert.equal(math.lineCents(line("200.00", 2, [{ price: "25.00", qty: 1 }])), 45000);
  assert.deepEqual(math.totals([line("0.05")], 10), { subtotal: 5, discount: 1, total: 4 });
  assert.deepEqual(
    math.totals(
      [line("200", 2, [{ price: "25", qty: 1 }]), line("200", 1, [{ price: "25", qty: 2 }])],
      10,
    ),
    { subtotal: 70000, discount: 7000, total: 63000 },
  );
  for (const price of ["NaN", "-1", "2.001", "1e6"]) assert.throws(() => math.cents(price));
});
test("modifier constraints count quantity, reject unknown, fractional, unavailable choices", () => {
  const group = {
    required: true,
    min_select: 0,
    max_select: 2,
    items: [
      { id: 1, is_available: true },
      { id: 2, is_available: false },
    ],
  };
  assert.equal(math.modifierValid([group], {}), false);
  assert.equal(math.modifierValid([group], { 1: 2 }), true);
  for (const selected of [{ 1: 3 }, { 1: 1.5 }, { 2: 1 }, { 99: 1 }])
    assert.equal(math.modifierValid([group], selected), false);
});
test("pickup wall time belongs to restaurant timezone and rejects impossible DST time", () => {
  assert.equal(math.zonedISO("2026-11-27T18:30", "Asia/Almaty"), "2026-11-27T13:30:00.000Z");
  assert.equal(math.wallInput(Date.parse("2026-11-27T13:30Z"), "Asia/Almaty"), "2026-11-27T18:30");
  assert.throws(() => math.zonedISO("2026-03-08T02:30", "America/New_York"));
  assert.equal(math.safeLink("javascript:alert(1)"), undefined);
});
test("owner keys persist before requests, are reused, and rotate only explicitly", () => {
  const key = operations.ensureOwner("unit", "pickup");
  assert.match(key, /^[0-9a-f]{64}$/);
  assert.equal(operations.ensureOwner("unit", "pickup"), key);
  assert.notEqual(operations.ensureOwner("unit", "reservations"), key);
  assert.notEqual(operations.ensureOwner("unit", "pickup", true), key);
});
test("lost create response recovers existing order without duplicate POST", async () => {
  let creates = 0,
    reads = 0;
  globalThis.fetch = async (path) => {
    if (path.includes("/current/"))
      return Response.json(++reads === 1 ? {} : { id: 42 }, { status: reads === 1 ? 404 : 200 });
    creates++;
    throw new TypeError("connection lost after commit");
  };
  assert.deepEqual(
    await operations.createOperation("unit", "pickup", "a".repeat(64), { items: [] }),
    { id: 42 },
  );
  assert.equal(creates, 1);
});
test("a failed create is not re-sent by itself; the next click sends the same key and body", async () => {
  const bodies = [];
  globalThis.fetch = async (path, options) => {
    if (path.includes("/current/")) return Response.json({}, { status: 404 });
    bodies.push(options.body);
    if (bodies.length === 1) throw new TypeError("connection lost before commit");
    return Response.json({ id: 43 }, { status: 201 });
  };
  const create = () =>
    operations.createOperation("unit", "reservations", "b".repeat(64), { guests: 2 });
  await assert.rejects(create(), TypeError);
  assert.equal(bodies.length, 1);
  assert.deepEqual(await create(), { id: 43 });
  assert.equal(bodies.length, 2);
  assert.equal(bodies[0], bodies[1]);
});
test("5xx does not start an automatic re-create", async () => {
  let creates = 0;
  globalThis.fetch = async (path) => {
    if (path.includes("/current/")) return Response.json({}, { status: 404 });
    creates++;
    return Response.json({ detail: "boom" }, { status: 502 });
  };
  await assert.rejects(
    operations.createOperation("unit", "pickup", "d".repeat(64), {}),
    (e) => e.status === 502,
  );
  assert.equal(creates, 1);
});
test("conflicts do not blindly retry create", async () => {
  let creates = 0;
  globalThis.fetch = async (path) => {
    if (path.includes("/current/")) return Response.json({}, { status: 404 });
    creates++;
    return Response.json({}, { status: 409 });
  };
  await assert.rejects(
    operations.createOperation("unit", "pickup", "c".repeat(64), {}),
    (e) => e.status === 409,
  );
  assert.equal(creates, 1);
});

test("opening hours use venue timezone and handle midnight closing", () => {
  const schedule = [
    { weekday: 4, closed: false, opens: "09:00:00", closes: "00:00:00" },
    { weekday: 5, closed: true, opens: "09:00:00", closes: "18:00:00" },
  ];
  assert.deepEqual(
    openingStatus(schedule, "Asia/Almaty", Date.parse("2026-11-27T23:55:00+05:00")),
    { closed: false, remaining: 5 },
  );
  assert.equal(
    openingStatus(schedule, "Asia/Almaty", Date.parse("2026-11-28T00:00:00+05:00")).closed,
    true,
  );
  schedule[0].closes = "02:00:00";
  assert.deepEqual(
    openingStatus(schedule, "Asia/Almaty", Date.parse("2026-11-28T01:55:00+05:00")),
    { closed: false, remaining: 5 },
  );
  assert.equal(openingStatus([], "Asia/Almaty", Date.now()), null);
  assert.equal(openingStatus(schedule, "invalid", Date.now()), null);
});

test("cuisine labels translate and do not repeat the suffix", () => {
  assert.equal(cuisineLabel("Европейская кухня", "ru"), "Европейская кухня");
  assert.equal(cuisineLabel("Европейская", "en"), "European cuisine");
  assert.equal(cuisineLabel("Европейская", "kk"), "Еуропалық асханасы");
  assert.equal(cuisineLabel("Европейская", "zh"), "欧洲菜系");
});

test("unknown cuisine values are shown as entered, without a cuisine suffix", () => {
  assert.equal(cuisineLabel("Ильинская", "ru"), "Ильинская");
  assert.equal(cuisineLabel("Lounge-ресторан", "en"), "Lounge-ресторан");
  assert.equal(cuisineLabel("", "ru"), "");
});

test("venue search matches every language variant of the city", () => {
  const venue = {
    id: "1",
    slug: "a",
    name: "Alpha",
    city: { ru: "Караганда", en: "Karaganda" },
    menuUrl: "/a/",
    pickupAvailable: false,
  };
  assert.equal(searchRestaurants([venue], "karaganda").length, 1);
  assert.equal(searchRestaurants([venue], "караганда alpha").length, 1);
  assert.equal(searchRestaurants([venue], "object").length, 0);
});

test("local menu dictionary normalizes source and supports four locales", () => {
  assert.equal(translateBackendText("  ОСНОВНОЕ   МЕНЮ ", "en"), "Main menu");
  assert.equal(translateBackendText("Latte", "zh"), "拿铁");
  assert.equal(translateBackendText("Латте", "kk"), "Латте");
  assert.equal(translateBackendText("Unknown seasonal dish", "en"), "Unknown seasonal dish");
});

test("public cover is authoritative, including empty values", () => {
  assert.equal(
    venueCover({
      cover_url: "https://test.mindtech.kz/media/cover.webp",
      background: "https://test.mindtech.kz/media/old.webp",
    }),
    "https://test.mindtech.kz/media/cover.webp",
  );
  assert.equal(venueCover({ cover_url: "", background: "/media/qr.webp" }), "");
  assert.equal(venueCover({ cover_url: null, background: "/media/qr.webp" }), "");
  assert.equal(
    venueCover({ background: "https://test.mindtech.kz/media/legacy.webp" }),
    "https://test.mindtech.kz/media/legacy.webp",
  );
});
test("booking requests only include arrival; future is validated", () => {
  const now = Date.parse("2026-11-28T00:00:00Z");
  const request = math.arrivalRequest("2026-12-20T19:00", "Asia/Almaty", now);
  assert.deepEqual(Object.keys(request), ["starts_at"]);
  assert.equal(Date.parse(request.starts_at), Date.parse("2026-12-20T19:00:00+05:00"));
  assert.throws(() => math.arrivalRequest("2026-11-27T19:00", "Asia/Almaty", now));
  for (const status of ["pending", "confirmed", "seated"])
    assert.equal(math.reservationTerminal(status), false);
  for (const status of ["completed", "cancelled", "declined"])
    assert.equal(math.reservationTerminal(status), true);
});

test("phone mask normalizes pasted numbers and maps cursor by digits", () => {
  for (const value of ["+7 (777) 890 88-77", "8 (777) 890-88-77", "7778908877"]) {
    const digits = phone.phoneDigits(value);
    assert.equal(digits, "7778908877");
    assert.equal(phone.formatPhone(digits), "(777) 890 88-77");
  }
  assert.equal(phone.formatPhone(""), "");
  assert.equal(phone.formatPhone("7778"), "(777) 8");
  const formatted = phone.formatPhone("7778908877");
  assert.equal(phone.phoneCaret(formatted, 3), 4);
  assert.equal(phone.phoneCaret(formatted, 4), 7);
  assert.equal(phone.phoneCaret(formatted, 10), 15);
  assert.equal("+7" + phone.phoneDigits(formatted), "+77778908877");
});

test("payment methods: plain codes (live) and objects with labels (backend task B11)", () => {
  assert.deepEqual(paymentOptions(["card", "cash"]), [
    { code: "card", label: null, logo: null },
    { code: "cash", label: null, logo: null },
  ]);
  assert.deepEqual(
    paymentOptions([
      { code: "card", label: "Картой при получении", logo: null, online: false },
      { code: "kaspi_qr", label: "Kaspi QR", logo: "/media/kaspi.svg", online: false },
      { code: "kaspi_qr", label: "Duplicate" },
      { label: "No code" },
      null,
      42,
      { code: "cash", label: "  " },
    ]),
    [
      { code: "card", label: "Картой при получении", logo: null },
      { code: "kaspi_qr", label: "Kaspi QR", logo: "/media/kaspi.svg" },
      { code: "cash", label: null, logo: null },
    ],
  );
  assert.deepEqual(paymentOptions(undefined), []);
  assert.deepEqual(paymentOptions({ code: "card" }), []);
});

test("pickup cancel: the backend decides (can_cancel); the panel explains the 24-hour rule", () => {
  const now = Date.parse("2026-12-11T12:00:00+05:00");
  const order = (status, hoursAhead, can_cancel = true) => ({
    status,
    can_cancel,
    pickup_at: new Date(now + hoursAhead * 3600000).toISOString(),
  });
  assert.equal(math.pickupCancellable(order("submitted", 2)), true);
  assert.equal(math.pickupCancellable(order("accepted", 30)), true);
  assert.equal(math.pickupCancellable(order("accepted", 37, false)), false);
  assert.equal(math.pickupCancellable(order("submitted", 3, false)), false);
  // Finished orders never, whatever the flag says.
  assert.equal(math.pickupCancellable(order("collected", 30)), false);
  assert.equal(math.pickupCancellable(order("cancelled", 30)), false);
  // "Too late" only for an accepted order the backend keeps inside the window.
  assert.equal(math.pickupTooLateToCancel(order("accepted", 3, false), now), true);
  assert.equal(math.pickupTooLateToCancel(order("accepted", 24, false), now), true);
  assert.equal(math.pickupTooLateToCancel(order("accepted", 30, false), now), false);
  assert.equal(math.pickupTooLateToCancel(order("accepted", 3, true), now), false);
  assert.equal(math.pickupTooLateToCancel(order("submitted", 3, false), now), false);
});

test("pickup payment: the four known codes from payment_methods, nothing without pickup", () => {
  const methods = [
    { code: "remote_kaspi", label: "Удалённая оплата — Kaspi", online: false },
    { code: "remote_halyk", label: "Удалённая оплата — Halyk" },
    { code: "kaspi_qr", label: "Kaspi QR", online: false, external_payment: true },
    "halyk_qr",
    "cash",
    { code: "card" },
    { code: "kaspi" },
  ];
  assert.deepEqual(
    payment.checkoutPayments({ available: true, payment_methods: methods }).map((o) => o.code),
    ["remote_kaspi", "remote_halyk", "kaspi_qr", "halyk_qr"],
  );
  // online does not hide anything; pickup off hides everything.
  assert.deepEqual(payment.checkoutPayments({ available: false, payment_methods: methods }), []);
  assert.deepEqual(
    payment.checkoutPayments({ available: true, payment_methods: ["card", "cash"] }),
    [],
  );

  assert.equal(payment.qrName("kaspi"), "Kaspi Рестораны");
  assert.equal(payment.qrName("halyk"), "Halyk Рестораны");
  assert.equal(payment.remoteBank("remote_kaspi"), "kaspi");
  assert.equal(payment.remoteBank("remote_Halyk"), "halyk");
  assert.equal(payment.remoteBank("kaspi_qr"), "");
  assert.equal(payment.remoteBank("remote_"), "");

  const paid = (fields) => payment.orderPayment({ payment_method: "", ...fields });
  assert.deepEqual(paid({ payment_method_code: "remote_kaspi", payment_bank: "kaspi" }), {
    code: "remote_kaspi",
    bank: "kaspi",
    remote: true,
  });
  assert.deepEqual(paid({ payment_method: "remote", payment_bank: "Halyk" }), {
    code: "remote",
    bank: "halyk",
    remote: true,
  });
  assert.deepEqual(paid({ payment_method_code: "halyk_qr" }), {
    code: "halyk_qr",
    bank: "",
    remote: false,
  });

  // The link: ready (payment_ready not false), HTTPS, and never for an invoice.
  const link = (fields) => payment.paymentLink({ payment_method: "", ...fields });
  const url = "https://pay.example/1";
  assert.equal(
    link({ payment_method_code: "kaspi_qr", payment_ready: true, payment_url: url }),
    url,
  );
  assert.equal(
    link({ payment_method_code: "kaspi_qr", payment_ready: false, payment_url: url }),
    "",
  );
  assert.equal(
    link({
      payment_method_code: "kaspi_qr",
      payment_ready: true,
      payment_url: "http://pay.example/1",
    }),
    "",
  );
  assert.equal(link({ payment_method_code: "kaspi_qr", payment_ready: true, payment_url: "" }), "");
  assert.equal(
    link({ payment_method_code: "remote_kaspi", payment_ready: true, payment_url: url }),
    "",
  );
});

test("menu items: by category order, then sort_order, then id", () => {
  const categories = [{ id: 9 }, { id: 3 }];
  const items = [
    { id: 5, category_id: 3, sort_order: 1 },
    { id: 4, category_id: 9, sort_order: 2 },
    { id: 2, category_id: 9, sort_order: 1 },
    { id: 1, category_id: 9, sort_order: 1 },
    { id: 7, category_id: 99, sort_order: 0 },
    { id: 6, category_id: 3 },
  ];
  assert.deepEqual(
    menu.sortItems(items, categories).map((i) => i.id),
    [1, 2, 4, 5, 6, 7],
  );
});

test("modifiers: a required group starts on its free option; radios swap, checkboxes toggle", () => {
  const mod = (id, price, is_available = true) => ({ id, name: `m${id}`, price, is_available });
  const milk = {
    id: 1,
    name: "Молоко",
    required: true,
    min_select: 1,
    max_select: 1,
    items: [mod(1, "0.00"), mod(2, "300.00")],
  };
  const syrup = {
    id: 2,
    name: "Сироп",
    required: false,
    min_select: 0,
    max_select: 2,
    items: [mod(3, "150.00"), mod(4, "0.00")],
  };
  const paid = { ...milk, id: 3, items: [mod(5, "100.00"), mod(6, "200.00")] };
  const soldOut = { ...milk, id: 4, items: [mod(7, "0.00", false), mod(8, "0.00")] };

  assert.equal(math.singleChoice(milk), true);
  assert.equal(math.singleChoice(syrup), false);
  // Free default only in required groups; a paid one is never chosen for the guest.
  assert.deepEqual(math.withDefaultModifiers([milk, syrup, paid, soldOut], {}), { 1: 1, 8: 1 });
  // A choice already made is kept.
  assert.deepEqual(math.withDefaultModifiers([milk], { 2: 1 }), { 2: 1 });

  // Radio: replaces the choice and cannot be emptied by a second click.
  assert.deepEqual(math.toggleModifier({ 1: 1 }, milk, 2), { 2: 1 });
  assert.deepEqual(math.toggleModifier({ 2: 1 }, milk, 2), { 2: 1 });
  // Checkbox: toggles.
  assert.deepEqual(math.toggleModifier({}, syrup, 3), { 3: 1 });
  assert.deepEqual(math.toggleModifier({ 3: 1, 4: 1 }, syrup, 3), { 4: 1 });
  // Optional group of one: a second option swaps instead of being refused.
  const one = { ...syrup, max_select: 1 };
  assert.deepEqual(math.toggleModifier({ 3: 1 }, one, 4), { 4: 1 });
  assert.deepEqual(math.toggleModifier({ 4: 1 }, one, 4), {});
});

test("phone: a typed digit never shifts the number; the country code is dropped", async () => {
  const { phoneEdit, formatPhone } = await server.ssrLoadModule("/src/utils/phone.ts");
  const full = "7471234567";
  const shown = formatPhone(full); // (747) 123 45-67
  // A slip in the middle of a full number: ignored, caret stays after the digit before it.
  const mid = shown.slice(0, 7) + "9" + shown.slice(7);
  assert.deepEqual(phoneEdit(full, mid, 8, "9"), { digits: full, count: 4 });
  // An extra digit at the end: ignored too (it used to cut the first 7 and shift everything).
  assert.deepEqual(phoneEdit(full, shown + "5", shown.length + 1, "5"), {
    digits: full,
    count: 10,
  });
  // A digit typed over a selected one replaces it.
  assert.equal(phoneEdit(full, "(747) 123 45-6", 14, null).digits, "747123456");
  assert.equal(phoneEdit("747123456", "(747) 123 45-68", 15, "8").digits, "7471234568");
  // Country code typed into the empty field: 8, or 7 after "+". A first 7 alone is the number.
  assert.deepEqual(phoneEdit("", "8", 1, "8"), { digits: "", count: 0 });
  assert.deepEqual(phoneEdit("", "7", 1, "7", true), { digits: "", count: 0 });
  assert.deepEqual(phoneEdit("", "7", 1, "7"), { digits: "7", count: 1 });
  // Pasted or autofilled numbers with +7 or 8 in front.
  assert.equal(phoneEdit("", "+7 747 123 45 67", 16, null).digits, full);
  assert.equal(phoneEdit("", "87471234567", 11, null).digits, full);
});
