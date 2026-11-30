import type { Restaurant } from "../types/restaurant";

import myataCover480Avif from "../assets/images/myata-cover-480.avif";
import myataCover800Avif from "../assets/images/myata-cover-800.avif";
import myataCover1080Avif from "../assets/images/myata-cover-1080.avif";
import myataCover480 from "../assets/images/myata-cover-480.webp";
import myataCover800 from "../assets/images/myata-cover-800.webp";
import myataCover1080 from "../assets/images/myata-cover-1080.webp";
import myataLogo from "../assets/images/myata-logo-192.webp";

/**
 * Local catalog of venues.
 *
 * Only confirmed data is stored here. Sources for Мята Lounge:
 * - name, logo, interior photo and welcome text (ru/kk/en) — the venue's own
 *   profile in Q1 (guest.mindtech.kz/myata, loaded from api.mindtech.kz/media/venues/…);
 * - venue type, city and menu link — provided by MindTech;
 * - Chinese texts and kk/en/zh venue type — translations made for this catalog.
 *
 * Address, opening hours and other fields are intentionally omitted until
 * they are confirmed. To add a venue, append an object to this array.
 */
export const restaurants: Restaurant[] = [
  {
    id: "myata",
    name: "Мята Lounge",
    slug: "myata",
    city: { ru: "Караганда", kk: "Қарағанды", en: "Karaganda", zh: "卡拉干达" },
    cuisine: {
      ru: "Lounge-ресторан",
      kk: "Lounge-мейрамхана",
      en: "Lounge restaurant",
      zh: "休闲酒廊餐厅",
    },
    description: {
      ru: "Ваш отдых в приоритете для нас!",
      kk: "Сіздің демалысыңыз — біздің басты басымдығымыз!",
      en: "Your relaxation is our priority!",
      zh: "您的放松是我们的首要任务！",
    },
    keywords: ["Myata", "Мята", "Mint", "Lounge"],
    // Temporary placeholder requested by MindTech until promotions come from the backend.
    promotion: { discountPercent: 10, pickupOnly: true },
    // No rating yet: reviews will come from the backend.
    logoUrl: myataLogo,
    coverUrl: myataCover800,
    cover: {
      src: myataCover800,
      webpSrcSet: `${myataCover480} 480w, ${myataCover800} 800w, ${myataCover1080} 1080w`,
      avifSrcSet: `${myataCover480Avif} 480w, ${myataCover800Avif} 800w, ${myataCover1080Avif} 1080w`,
      width: 1080,
      height: 675,
    },
    menuUrl: "#/restaurant/myata",
    pickupAvailable: true,
    isActive: true,
  },
];
