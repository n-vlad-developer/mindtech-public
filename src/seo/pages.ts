/**
 * Static pages and files made at build time (scripts/prerender.mjs) for search engines and AI
 * crawlers that do not run JavaScript: per-venue index.html with title, description, social
 * tags, schema.org data and a plain-text menu in <noscript>; sitemap.xml; llms.txt.
 * The app replaces all of this at runtime with the same data (useDocumentMeta).
 */
import { mediaUrl } from "../services/api";
import type { Bootstrap, Venue } from "../types/public-api";
import { catalogJsonLd, restaurantJsonLd, type MenuContent } from "../utils/structuredData";
import { venueCover } from "../utils/venueCover";

export interface VenueData {
  boot: Bootstrap;
  menus: MenuContent[];
}

export const SITE_TITLE = "Q1 Самовывоз — заведения Караганды";
export const SITE_DESCRIPTION =
  "Каталог заведений Караганды. Выберите заведение и откройте его меню в Q1.";

const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

/** Drops invisible characters that sometimes come with pasted addresses. */
const INVISIBLE = new RegExp(
  `[${String.fromCharCode(0x200b)}-${String.fromCharCode(0x200d)}${String.fromCharCode(0xfeff)}]`,
  "g",
);
const clean = (text: string) => text.replace(INVISIBLE, "").trim();

const escapeHtml = (text: string) =>
  clean(text).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const jsonLdScript = (data: object) =>
  `<script type="application/ld+json" id="page-structured-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const venuePath = (slug: string) => `/${encodeURIComponent(slug)}/`;

const money = (price: string, currency: string) =>
  `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(Number(price))} ${currency === "KZT" || !currency ? "₸" : currency}`;

const ratingForms = { one: "оценка", few: "оценки", many: "оценок", other: "оценки" } as const;
const ratings = (n: number) =>
  `${n} ${ratingForms[new Intl.PluralRules("ru").select(n) as keyof typeof ratingForms] ?? "оценок"}`;

/** Text the venue page uses for its title and description (Russian, as the default language). */
export function venueMeta(boot: Bootstrap) {
  const v = boot.venue;
  return {
    title: `${v.name} — меню${boot.mode === "pickup" ? " и самовывоз" : ""} | Q1`,
    description:
      v.welcome_text?.ru ||
      v.description ||
      [v.name, v.cuisine, v.address, v.city].filter(Boolean).join(", ") +
        ". Меню" +
        (boot.mode === "pickup" ? " и заказ на самовывоз" : "") +
        " в Q1.",
  };
}

/** Opening hours with equal neighbouring days merged: "Пн–Пт 10:00–23:00; Сб–Вс 12:00–02:00". */
export function hoursText(hours: Venue["opening_hours"]) {
  if (!hours?.length) return "";
  const perDay = DAYS.map((_, weekday) => {
    const shifts = hours.filter((h) => h.weekday === weekday && !h.closed);
    return shifts.length
      ? shifts.map((h) => `${h.opens.slice(0, 5)}–${h.closes.slice(0, 5)}`).join(", ")
      : "выходной";
  });
  if (perDay.every((day) => day === perDay[0])) return `ежедневно ${perDay[0]}`;
  const groups: { from: number; to: number; text: string }[] = [];
  perDay.forEach((text, day) => {
    const last = groups.at(-1);
    if (last?.text === text) last.to = day;
    else groups.push({ from: day, to: day, text });
  });
  return groups
    .map((g) => `${DAYS[g.from]}${g.to > g.from ? "–" + DAYS[g.to] : ""} ${g.text}`)
    .join("; ");
}

/** Replaces the title, meta tags, canonical and JSON-LD of the built index.html. */
function withHead(
  html: string,
  page: { title: string; description: string; url: string; image?: string; jsonLd: object },
) {
  const set = (pattern: RegExp, value: string) => {
    html = html.replace(pattern, (_all, start: string, end: string) => start + value + end);
  };
  const meta = (attr: string, key: string, value: string) =>
    set(new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`), escapeHtml(value));
  set(/(<title>)[^<]*(<\/title>)/, escapeHtml(page.title));
  meta("name", "description", page.description);
  meta("property", "og:title", page.title);
  meta("property", "og:description", page.description);
  meta("name", "twitter:title", page.title);
  meta("name", "twitter:description", page.description);
  if (page.image) {
    meta("property", "og:image", page.image);
    meta("name", "twitter:image", page.image);
  }
  const extra = [
    // Canonical and og:url need the public domain (VITE_SITE_URL); the app sets them otherwise.
    ...(page.url.startsWith("http")
      ? [
          `<link rel="canonical" href="${escapeHtml(page.url)}" />`,
          `<meta property="og:url" content="${escapeHtml(page.url)}" />`,
        ]
      : []),
    jsonLdScript(page.jsonLd),
  ];
  return html.replace("</head>", `    ${extra.join("\n    ")}\n  </head>`);
}

const withBody = (html: string, content: string) =>
  html.replace(
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript>\n      <main style="max-width: 760px; margin: 0 auto; padding: 24px; font-family: system-ui, sans-serif; line-height: 1.5; color: #f5f5f2">\n${content}\n      </main>\n    </noscript>`,
  );

/** index.html of a venue page. */
export function venuePage(template: string, data: VenueData, siteUrl: string) {
  const { boot, menus } = data;
  const v = boot.venue;
  const url = siteUrl + venuePath(v.slug);
  const image = venueCover(v) || mediaUrl(v.logo);
  const { title, description } = venueMeta(boot);
  const hours = hoursText(v.opening_hours);
  const menuHtml = menus
    .map((menu) =>
      [
        menus.length > 1 ? `<h2>${escapeHtml(menu.name)}</h2>` : "<h2>Меню</h2>",
        ...menu.categories.map((category) => {
          const dishes = menu.items.filter(
            (item) => item.category_id === category.id && item.is_available !== false,
          );
          if (!dishes.length) return "";
          return `<h3>${escapeHtml(category.name)}</h3><ul>${dishes
            .map(
              (item) =>
                `<li>${escapeHtml(item.name)}${Number(item.price) > 0 ? ` — ${escapeHtml(money(item.price, item.currency))}` : ""}${item.description ? `<br /><small>${escapeHtml(item.description)}</small>` : ""}</li>`,
            )
            .join("")}</ul>`;
        }),
      ].join("\n"),
    )
    .join("\n");
  const body = [
    `<p><a href="/" style="color: #cae213">← Все заведения Караганды</a></p>`,
    `<h1>${escapeHtml(v.name)}</h1>`,
    `<p>${escapeHtml([v.cuisine, v.address, v.city].filter(Boolean).join(" · "))}</p>`,
    description ? `<p>${escapeHtml(description)}</p>` : "",
    hours ? `<p>Часы работы: ${escapeHtml(hours)}</p>` : "",
    boot.mode === "pickup"
      ? `<p>Заказ на самовывоз${Number(boot.pickup.discount_percent) > 0 ? ` со скидкой ${escapeHtml(String(Number(boot.pickup.discount_percent)))}%` : ""} и меню — на этой странице (нужен JavaScript).</p>`
      : "",
    menuHtml,
  ]
    .filter(Boolean)
    .join("\n");
  return withBody(
    withHead(template, {
      title,
      description,
      url,
      image: /^https?:\/\//.test(image) ? image : undefined,
      jsonLd: restaurantJsonLd(boot, url, image, menus),
    }),
    body,
  );
}

type CatalogVenue = Pick<Venue, "name" | "slug" | "address" | "city" | "cuisine">;

/** index.html of the catalog: the list of venues as links (crawlers find every venue page). */
export function catalogPage(template: string, venues: CatalogVenue[], siteUrl: string) {
  const list = venues
    .map(
      (v) =>
        `<li><a href="${venuePath(v.slug)}" style="color: #cae213">${escapeHtml(v.name)}</a>${[v.cuisine, v.address].filter(Boolean).length ? ` — ${escapeHtml([v.cuisine, v.address].filter(Boolean).join(", "))}` : ""}</li>`,
    )
    .join("\n");
  return withBody(
    withHead(template, {
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      url: siteUrl + "/",
      jsonLd: catalogJsonLd(venues, siteUrl),
    }),
    `<h1>${escapeHtml(SITE_TITLE)}</h1>\n<p>${escapeHtml(SITE_DESCRIPTION)} Закажите заранее и заберите без очереди.</p>\n<ul>\n${list}\n</ul>\n<p>Для заказа включите JavaScript.</p>`,
  );
}

/** sitemap.xml (needs the public domain). */
export function sitemap(siteUrl: string, slugs: string[], date: string) {
  const urls = ["/", ...slugs.map(venuePath)]
    .map(
      (path) =>
        `  <url><loc>${escapeHtml(siteUrl + path)}</loc><lastmod>${date}</lastmod><changefreq>daily</changefreq></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/**
 * llms.txt (llmstxt.org): a plain Markdown summary for AI assistants; `full` adds every menu.
 */
export function llmsTxt(venues: VenueData[], siteUrl: string, full = false) {
  const link = (path: string) => siteUrl + path;
  const lines = [
    "# Q1 Самовывоз",
    "",
    "> Каталог заведений Караганды (Казахстан) на платформе Q1 от Mind Technology: меню, заказ еды на самовывоз (часто со скидкой) и бронирование столов. Языки: русский, казахский, английский, китайский.",
    "",
    "Как заказать: откройте страницу заведения, добавьте блюда в корзину, выберите время выдачи и оплату (картой или наличными при получении), оставьте имя и телефон. Статус заказа обновляется на странице. Бронь стола: дата, время прихода, число гостей и стол на схеме зала.",
    "",
    "## Заведения",
    "",
  ];
  for (const { boot, menus } of venues) {
    const v = boot.venue;
    const facts = [
      v.cuisine,
      [v.address, v.city].filter(Boolean).join(", "),
      boot.mode === "pickup"
        ? `самовывоз${Number(boot.pickup.discount_percent) > 0 ? ` со скидкой ${Number(boot.pickup.discount_percent)}%` : ""}`
        : "только меню",
      boot.features.reservations_enabled ? "бронь столов" : "",
      v.review_rating?.average != null && v.review_rating.count > 0
        ? `рейтинг ${v.review_rating.average} (${ratings(v.review_rating.count)})`
        : "",
    ].filter(Boolean);
    lines.push(`- [${clean(v.name)}](${link(venuePath(v.slug))}): ${clean(facts.join("; "))}`);
    if (!full) continue;
    const hours = hoursText(v.opening_hours);
    if (v.description) lines.push(`  ${v.description}`);
    if (hours) lines.push(`  Часы работы: ${hours}`);
    for (const menu of menus)
      for (const category of menu.categories) {
        const dishes = menu.items.filter(
          (item) => item.category_id === category.id && item.is_available !== false,
        );
        if (!dishes.length) continue;
        lines.push(`  - ${menus.length > 1 ? `${menu.name} / ` : ""}${category.name}:`);
        for (const item of dishes)
          lines.push(
            `    - ${item.name}${Number(item.price) > 0 ? ` — ${money(item.price, item.currency)}` : ""}`,
          );
      }
  }
  if (!full) lines.push("", "## Подробнее", "", `- [Все меню с ценами](${link("/llms-full.txt")})`);
  return lines.join("\n") + "\n";
}
