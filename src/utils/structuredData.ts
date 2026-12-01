import type { Bootstrap, Category, Item, Venue } from "../types/public-api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** One menu of a venue with its categories and dishes. */
export interface MenuContent {
  name: string;
  categories: Category[];
  items: Item[];
}

/** schema.org Menu → MenuSection (category) → MenuItem with price. */
export function menuJsonLd(menus: MenuContent[]) {
  const sections = (menu: MenuContent) =>
    menu.categories
      .map((category) => ({
        "@type": "MenuSection",
        name: category.name,
        hasMenuItem: menu.items
          .filter((item) => item.category_id === category.id && item.is_available !== false)
          .map((item) => ({
            "@type": "MenuItem",
            name: item.name,
            ...(item.description ? { description: item.description } : {}),
            ...(Number(item.price) > 0
              ? {
                  offers: {
                    "@type": "Offer",
                    price: Number(item.price),
                    priceCurrency: item.currency || "KZT",
                  },
                }
              : {}),
          })),
      }))
      .filter((section) => section.hasMenuItem.length);
  return menus
    .map((menu) => ({ "@type": "Menu", name: menu.name, hasMenuSection: sections(menu) }))
    .filter((menu) => menu.hasMenuSection.length);
}

/**
 * schema.org Restaurant for a venue page (search engines read it as rich results).
 * Only fields the API actually provides are included; with `menus` the dishes are listed too.
 */
export function restaurantJsonLd(
  boot: Bootstrap,
  pageUrl: string,
  imageUrl: string,
  menus: MenuContent[] = [],
) {
  const menu = menuJsonLd(menus);
  const v = boot.venue;
  const rating = v.review_rating;
  const hours = (v.opening_hours ?? [])
    .filter((d) => !d.closed && d.opens.slice(0, 5) !== d.closes.slice(0, 5))
    .map((d) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${DAYS[d.weekday]}`,
      opens: d.opens.slice(0, 5),
      closes: d.closes.slice(0, 5),
    }));
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: v.name,
    url: pageUrl,
    hasMenu: menu.length === 1 ? { ...menu[0], url: pageUrl } : menu.length ? menu : pageUrl,
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(v.description ? { description: v.description } : {}),
    ...(v.cuisine ? { servesCuisine: v.cuisine } : {}),
    ...(v.address || v.city
      ? {
          address: {
            "@type": "PostalAddress",
            ...(v.address ? { streetAddress: v.address } : {}),
            ...(v.city ? { addressLocality: v.city } : {}),
            addressCountry: "KZ",
          },
        }
      : {}),
    ...(rating?.average != null && rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.average,
            reviewCount: rating.count,
            bestRating: rating.max_stars || 5,
          },
        }
      : {}),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    acceptsReservations: Boolean(boot.features.reservations_enabled),
  };
}

/** Home page: the site, its operator and the list of venues. */
export function catalogJsonLd(
  venues: Pick<Venue, "name" | "slug" | "address" | "city" | "cuisine">[],
  siteUrl: string,
) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Q1 Самовывоз",
        url: siteUrl + "/",
        inLanguage: ["ru", "kk", "en", "zh"],
        description: "Каталог заведений Караганды: меню, заказ на самовывоз и бронирование столов.",
        publisher: {
          "@type": "Organization",
          name: "Mind Technology",
          url: "https://mindtech.kz/",
        },
      },
      {
        "@type": "ItemList",
        name: "Заведения Караганды",
        itemListElement: venues.map((venue, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${siteUrl}/${encodeURIComponent(venue.slug)}/`,
          name: venue.name,
        })),
      },
    ],
  };
}
