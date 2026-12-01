import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "vite";

// No HMR socket: tests only load modules, and the port may be taken by a running dev server.
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  logLevel: "warn",
});
after(() => server.close());
const seo = await server.ssrLoadModule("/src/seo/pages.ts");
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
const template = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const boot = fixture("bootstrap");
const menus = [
  { name: "Основное", categories: fixture("menu").categories, items: fixture("items").items },
];
const SITE = "https://pickup.example.kz";
const jsonLd = (html) =>
  JSON.parse(
    html.match(/<script type="application\/ld\+json" id="page-structured-data">(.*?)<\/script>/)[1],
  );

test("venue page: title, description, canonical, menu in JSON-LD and noscript", () => {
  const html = seo.venuePage(template, { boot, menus }, SITE);
  assert.match(html, /<title>Demo Kitchen — меню и самовывоз \| Q1<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/pickup\.example\.kz\/q1-demo\/" \/>/);
  assert.match(
    html,
    /<meta property="og:title" content="Demo Kitchen — меню и самовывоз \| Q1" \/>/,
  );
  assert.equal(html.match(/<title>/g).length, 1);
  const data = jsonLd(html);
  assert.equal(data["@type"], "Restaurant");
  assert.equal(data.hasMenu["@type"], "Menu");
  const dish = data.hasMenu.hasMenuSection[0].hasMenuItem[0];
  assert.equal(dish["@type"], "MenuItem");
  assert.equal(dish.offers.priceCurrency, "KZT");
  const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
  assert.match(noscript, /<h1>Demo Kitchen<\/h1>/);
  assert.match(noscript, /<li>.+ — .+ ₸/);
});

test("venue page without a domain: no canonical, relative links stay", () => {
  const html = seo.venuePage(template, { boot, menus }, "");
  assert.doesNotMatch(html, /rel="canonical"/);
  assert.equal(jsonLd(html).url, "/q1-demo/");
});

test("text from the API is escaped in HTML and JSON-LD", () => {
  const evil = structuredClone(boot);
  evil.venue.name = `</script><script>alert(1)</script> "Кафе" & Co`;
  const html = seo.venuePage(template, { boot: evil, menus }, SITE);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;\/script&gt;/);
  assert.equal(jsonLd(html).name, evil.venue.name);
});

test("catalog page links every venue; sitemap and llms.txt", () => {
  const venues = fixture("catalog").venues;
  const html = seo.catalogPage(template, venues, SITE);
  assert.match(html, /<a href="\/q1-demo\/"/);
  const graph = jsonLd(html)["@graph"];
  assert.deepEqual(
    graph.map((g) => g["@type"]),
    ["WebSite", "ItemList"],
  );
  assert.match(
    seo.sitemap(SITE, ["q1-demo"], "2026-12-01"),
    /<loc>https:\/\/pickup\.example\.kz\/q1-demo\/<\/loc>/,
  );
  const short = seo.llmsTxt([{ boot, menus }], SITE);
  assert.match(short, /^# Q1 Самовывоз/);
  assert.match(
    short,
    /- \[Demo Kitchen\]\(https:\/\/pickup\.example\.kz\/q1-demo\/\): .*самовывоз со скидкой 10%/,
  );
  assert.match(seo.llmsTxt([{ boot, menus }], SITE, true), /    - .+ — .+ ₸/);
});

test("opening hours: equal days are merged", () => {
  const day = (weekday, opens, closes, closed = false) => ({ weekday, opens, closes, closed });
  const every = [0, 1, 2, 3, 4, 5, 6].map((d) => day(d, "10:00:00", "23:00:00"));
  assert.equal(seo.hoursText(every), "ежедневно 10:00–23:00");
  const week = [0, 1, 2, 3, 4]
    .map((d) => day(d, "10:00", "22:00"))
    .concat([day(5, "12:00", "02:00"), day(6, "", "", true)]);
  assert.equal(seo.hoursText(week), "Пн–Пт 10:00–22:00; Сб 12:00–02:00; Вс выходной");
  assert.equal(seo.hoursText([]), "");
});

test("llms.txt: rating plural and no invisible characters", () => {
  const venue = structuredClone(boot);
  venue.venue.address = String.fromCharCode(0x200b) + "Университетская улица, 28/3";
  venue.venue.review_rating = { average: 4, count: 1, min_stars: 1, max_stars: 5 };
  const text = seo.llmsTxt([{ boot: venue, menus }], SITE);
  assert.match(text, /рейтинг 4 \(1 оценка\)/);
  assert.ok(!text.includes(String.fromCharCode(0x200b)));
});
