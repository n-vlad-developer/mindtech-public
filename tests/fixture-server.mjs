// Local integration fixture only. Never forwards traffic to MindTech.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
const pickup = new Map(),
  bookings = new Map();
let sequence = 100;
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  let raw = "";
  for await (const part of req) raw += part;
  const body = raw ? JSON.parse(raw) : {};
  const send = (data, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  const route = url.pathname.replace("/api/guest/public/", "");
  if (req.method === "GET") {
    const name =
      route === ""
        ? "catalog"
        : route === "q1-demo/"
          ? "bootstrap"
          : route.endsWith("/modifiers/")
            ? "modifiers"
            : route.endsWith("/availability/")
              ? "availability"
              : route.endsWith("/menu/")
                ? "menu"
                : route.endsWith("/items/")
                  ? "items"
                  : null;
    if (!name) return send({}, 404);
    const data = fixture(name);
    if (name === "items") data.items[0].name = "Чай";
    return send(data);
  }
  const isPickup = route.includes("/pickup/");
  const store = isPickup ? pickup : bookings;
  const key = body.owner_key;
  if (!/^[0-9a-f]{64}$/.test(key || "")) return send({}, 400);
  if (route.endsWith("/current/")) return send(store.get(key) || {}, store.has(key) ? 200 : 404);
  if (route.endsWith("/cancel/")) {
    const current = store.get(key);
    if (!current) return send({}, 404);
    current.status = "cancelled";
    current.can_cancel = false;
    return send(current);
  }
  if (store.has(key)) return send(store.get(key));
  if (isPickup) {
    const result = fixture("pickup-current");
    result.order.id = ++sequence;
    result.pickup_at = body.pickup_at;
    // As the backend answers: the code (also for the remote + payment_bank pair) and the bank.
    const code = body.payment_bank ? `remote_${body.payment_bank}` : body.payment_method;
    result.payment_method = code;
    result.payment_method_code = code;
    result.payment_bank = code.startsWith("remote_") ? code.slice(7) : null;
    result.payment_ready = false;
    result.payment_url = null;
    result.order.items = body.items.map((l, i) => ({
      id: i + 1,
      name: "Чай",
      qty: l.qty,
      price: "200.00",
      comment: l.comment,
      modifiers: l.modifiers.map((m) => ({ name: "Лимон", qty: m.qty, price: "25.00" })),
      line_total: ((200 + l.modifiers.reduce((n, m) => n + m.qty * 25, 0)) * l.qty).toFixed(2),
    }));
    result.order.subtotal = result.order.items
      .reduce((n, l) => n + Number(l.line_total), 0)
      .toFixed(2);
    result.order.total = (Number(result.order.subtotal) * 0.9).toFixed(2);
    result.order.pickup_discount_amount = (
      Number(result.order.subtotal) - Number(result.order.total)
    ).toFixed(2);
    store.set(key, result);
    return send(result, 201);
  }
  if (route.endsWith("/reservations/")) {
    if ("ends_at" in body || "duration_minutes" in body)
      return send({ detail: "Arrival only" }, 400);
    const result = {
      ...fixture("reservation-current"),
      ...body,
      id: ++sequence,
      status: "pending",
    };
    delete result.owner_key;
    store.set(key, result);
    return send(result, 201);
  }
  send({}, 404);
}).listen(18300, "127.0.0.1", () => console.log("Local fixtures: http://127.0.0.1:18300"));
