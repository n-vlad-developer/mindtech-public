// After `vite build`: writes static pages for crawlers that do not run JavaScript (Yandex,
// AI assistants, link previews) from the public API — dist/index.html (catalog),
// dist/<slug>/index.html (venue with menu), llms.txt, llms-full.txt and, when the public domain
// is known (VITE_SITE_URL), sitemap.xml plus a Sitemap line in robots.txt.
// Only public GET requests are made. Never fails the build: without the API the site stays a
// plain SPA. PRERENDER=off skips it (CI); the first argument picks the .env mode (default production).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, loadEnv } from "vite";

if (process.env.PRERENDER === "off") {
  console.log("prerender: skipped (PRERENDER=off)");
  process.exit(0);
}

const mode = process.argv[2] || "production";
const env = loadEnv(mode, process.cwd(), "VITE_");
const api = (env.VITE_API_ORIGIN || "https://api.mindtech.kz").replace(/\/$/, "");
const site = (env.VITE_SITE_URL || "").replace(/\/$/, "");
const dist = new URL("../dist/", import.meta.url);
if (!existsSync(new URL("index.html", dist))) {
  console.error("prerender: dist/index.html not found, run vite build first");
  process.exit(0);
}

async function get(path) {
  const response = await fetch(api + path, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`${response.status} ${path}`);
  return response.json();
}

async function allPages(path, field) {
  const items = [];
  for (let offset = 0, seen = new Set(); offset !== null && !seen.has(offset);) {
    seen.add(offset);
    const page = await get(path(offset));
    items.push(...page[field]);
    offset = page.next_offset ?? null;
  }
  return items;
}

const server = await createServer({
  mode,
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  logLevel: "error",
});

try {
  const seo = await server.ssrLoadModule("/src/seo/pages.ts");
  const catalog = await allPages((o) => `/api/guest/public/?limit=48&offset=${o}`, "venues");
  const venues = [...new Map(catalog.map((v) => [v.id, v])).values()];
  const template = readFileSync(new URL("index.html", dist), "utf8");
  if (template.includes('id="page-structured-data"'))
    throw new Error("dist is already prerendered, run vite build again");
  const data = [];
  for (const venue of venues) {
    const slug = encodeURIComponent(venue.slug);
    try {
      const boot = await get(`/api/guest/public/${slug}/?lang=ru`);
      const menus = [];
      for (const menu of boot.menus) {
        const { categories } = await get(
          `/api/guest/public/${slug}/menu/?menu_id=${menu.id}&lang=ru`,
        );
        const items = await allPages(
          (o) =>
            `/api/guest/public/${slug}/items/?menu_id=${menu.id}&lang=ru&limit=100&offset=${o}`,
          "items",
        );
        menus.push({ name: menu.name, categories, items });
      }
      data.push({ boot, menus });
      const dir = new URL(`${slug}/`, dist);
      mkdirSync(dir, { recursive: true });
      writeFileSync(new URL("index.html", dir), seo.venuePage(template, { boot, menus }, site));
    } catch (error) {
      console.warn(`prerender: ${venue.slug} skipped (${error.message})`);
    }
  }
  writeFileSync(new URL("index.html", dist), seo.catalogPage(template, venues, site));
  writeFileSync(new URL("llms.txt", dist), seo.llmsTxt(data, site));
  writeFileSync(new URL("llms-full.txt", dist), seo.llmsTxt(data, site, true));
  if (site) {
    const date = new Date().toISOString().slice(0, 10);
    writeFileSync(
      new URL("sitemap.xml", dist),
      seo.sitemap(
        site,
        data.map((d) => d.boot.venue.slug),
        date,
      ),
    );
    const robots = readFileSync(new URL("robots.txt", dist), "utf8").trimEnd();
    writeFileSync(new URL("robots.txt", dist), `${robots}\n\nSitemap: ${site}/sitemap.xml\n`);
  }
  console.log(
    `prerender: ${data.length}/${venues.length} venue pages, llms.txt` +
      (site ? ", sitemap.xml" : " (no sitemap: VITE_SITE_URL is empty)") +
      ` — from ${api}`,
  );
} catch (error) {
  console.warn(`prerender: skipped, the site stays a plain SPA (${error.message})`);
} finally {
  await server.close();
}
