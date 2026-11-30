// Generates the social preview (public/brand/og-image.png, 1200×630) and the web app icons
// (public/brand/q1-icon-192.png, q1-icon-512.png) from the Q1 logo and the site fonts.
// Run after a brand change: `node scripts/brand-images.mjs` (uses the installed Google Chrome).
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
// Fonts are inlined: a page made with setContent cannot load file:// URLs.
const file = (path) =>
  `data:font/woff2;base64,${readFileSync(new URL(path, root)).toString("base64")}`;
const paths = readFileSync(new URL("src/assets/logos/q1-paths.ts", root), "utf8");
const path = (name) =>
  paths.match(new RegExp(`${name} = ([\`"])([^\`"]+)\\1`))[2].replace(/\s+/g, " ");
const [Q, TAIL, ONE] = ["Q1_Q_PATH", "Q1_TAIL_PATH", "Q1_ONE_PATH"].map(path);
const mark = (width) =>
  `<svg width="${width}" viewBox="23 51 710 459"><path d="${Q}" fill="#FAFAFA"/><path d="${TAIL}" fill="#CAE213"/><path d="${ONE}" fill="#CAE213"/></svg>`;

const fonts = `
@font-face { font-family: Geist; src: url(${file("node_modules/@fontsource-variable/geist/files/geist-cyrillic-wght-normal.woff2")}); font-weight: 100 900; unicode-range: U+0400-04FF; }
@font-face { font-family: Geist; src: url(${file("node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2")}); font-weight: 100 900; }
@font-face { font-family: Montserrat; src: url(${file("node_modules/@fontsource/montserrat/files/montserrat-latin-600-normal.woff2")}); font-weight: 600; }
@font-face { font-family: Montserrat; src: url(${file("node_modules/@fontsource/montserrat/files/montserrat-latin-500-normal.woff2")}); font-weight: 500; }
* { margin: 0; box-sizing: border-box; }
`;

const og = `<!doctype html><html><head><style>${fonts}
body { width: 1200px; height: 630px; background: #080908; color: #f5f5f2; font-family: Geist, sans-serif;
  display: flex; flex-direction: column; justify-content: center; padding: 0 96px; position: relative; overflow: hidden; }
.glow { position: absolute; right: -220px; top: -260px; width: 760px; height: 760px; border-radius: 50%;
  background: radial-gradient(circle, rgb(202 226 19 / 0.22), transparent 62%); }
.lockup { display: flex; align-items: center; gap: 26px; }
.text { display: flex; flex-direction: column; gap: 12px; font-family: Montserrat, sans-serif; line-height: 1; }
.wordmark { font-size: 34px; font-weight: 600; color: #cae213; }
.byline { font-size: 22px; font-weight: 500; color: #b6b7b1; letter-spacing: 0.025em; }
h1 { margin-top: 64px; font-size: 64px; font-weight: 650; letter-spacing: -0.03em; line-height: 1.08; }
p { margin-top: 22px; font-size: 30px; color: #a3a4a0; }
</style></head><body><div class="glow"></div>
<div class="lockup">${mark(150)}<div class="text"><span class="wordmark">Pickup and Delivery</span><span class="byline">by Mind Technology</span></div></div>
<h1>Заведения Караганды</h1>
<p>Закажите заранее и заберите без очереди</p>
</body></html>`;

const browser = await chromium.launch({
  channel: process.env.PW_BROWSER === "chromium" ? undefined : "chrome",
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(og);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL("public/brand/og-image.png", root)) });

const icon = readFileSync(new URL("public/brand/q1-icon.svg", root), "utf8");
for (const size of [192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${icon.replace("<svg ", `<svg style="display:block;width:${size}px;height:${size}px" `)}</body></html>`,
  );
  await page.screenshot({
    path: fileURLToPath(new URL(`public/brand/q1-icon-${size}.png`, root)),
    omitBackground: true,
  });
}
await browser.close();
console.log("public/brand: og-image.png, q1-icon-192.png, q1-icon-512.png");
