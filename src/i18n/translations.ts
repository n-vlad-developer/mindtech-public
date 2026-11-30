import type { Locale } from "./locales";

/**
 * Interface strings in four languages.
 * Russian, Kazakh and English footer / language-menu / loader strings are taken
 * verbatim from the existing Q1 frontend (guest.mindtech.kz); Chinese is added here.
 */
export interface Messages {
  meta: { title: string; description: string };
  skip: string;
  homeLabel: string;
  language: { label: string };
  search: {
    label: string;
    placeholder: string;
    clear: string;
    found: (count: number) => string;
    emptyTitle: string;
    emptyText: (query: string) => string;
    reset: string;
  };
  intro: { title: string; text: string };
  count: (count: number) => string;
  card: {
    pickup: string;
    openMenu: string;
    inQ1: string;
    unavailable: string;
    menuUnavailable: string;
    address: string;
    /** Promotion badge, e.g. "Скидка 10% на самовывоз". */
    promo: (percent: number, pickupOnly: boolean) => string;
    /** Suffix for a capped discount; receives the formatted amount ("2 900 ₸"). */
    promoMax: (amount: string) => string;
    /** Accessible description of a rating. */
    rating: (score: string, count?: number) => string;
    noReviews: string;
  };
  states: {
    loading: string;
    emptyTitle: string;
    emptyText: string;
    errorTitle: string;
    errorText: string;
    retry: string;
  };
  footer: { documents: string; rights: string };
  loader: { loading: string; lines: [string, string] };
}

const ruPlural = new Intl.PluralRules("ru-RU");
const ruVenues = (n: number) =>
  `${n} ${{ one: "заведение", few: "заведения", many: "заведений" }[ruPlural.select(n) as string] ?? "заведения"}`;

const ruReviews = (n: number) =>
  `${n} ${{ one: "отзыв", few: "отзыва", many: "отзывов" }[ruPlural.select(n) as string] ?? "отзыва"}`;

export const messages: Record<Locale, Messages> = {
  ru: {
    meta: {
      title: "Q1 Самовывоз — заведения Караганды",
      description: "Каталог заведений Караганды. Выберите заведение и откройте его меню в Q1.",
    },
    skip: "К заведениям",
    homeLabel: "Q1 Pickup and Delivery by Mind Technology — на главную",
    language: { label: "Выбрать язык" },
    search: {
      label: "Поиск заведений",
      placeholder: "Поиск заведений, кухни и блюд",
      clear: "Очистить поиск",
      found: (n) => `Найдено: ${n}`,
      emptyTitle: "Ничего не нашлось",
      emptyText: (q) => `По запросу «${q}» заведений нет. Попробуйте другое название.`,
      reset: "Сбросить поиск",
    },
    intro: {
      title: "Заведения Караганды",
      text: "Откройте меню любимого заведения в Q1.",
    },
    count: ruVenues,
    card: {
      pickup: "Самовывоз",
      openMenu: "Открыть меню",
      inQ1: "в Q1",
      unavailable: "Временно недоступно",
      menuUnavailable: "Меню сейчас недоступно",
      address: "Адрес",
      promo: (p, pickup) => (pickup ? `Скидка ${p}% на самовывоз` : `Скидка ${p}%`),
      promoMax: (amount) => `макс. ${amount}`,
      rating: (score, count) => `Рейтинг ${score} из 5${count ? `, ${ruReviews(count)}` : ""}`,
      noReviews: "Пока нет отзывов",
    },
    states: {
      loading: "Загружаем заведения…",
      emptyTitle: "Заведений пока нет",
      emptyText: "Как только заведения Караганды подключатся, они появятся здесь.",
      errorTitle: "Не удалось загрузить заведения",
      errorText: "Проверьте подключение к интернету и попробуйте ещё раз.",
      retry: "Повторить",
    },
    footer: { documents: "Документы", rights: "Все права защищены." },
    loader: { loading: "Загрузка", lines: ["Все возможности", "в одном QR"] },
  },

  kk: {
    meta: {
      title: "Q1 — Қарағанды мекемелері",
      description: "Қарағанды мекемелерінің каталогы. Мекемені таңдап, оның мәзірін Q1‑де ашыңыз.",
    },
    skip: "Мекемелерге өту",
    homeLabel: "Q1 Pickup and Delivery by Mind Technology — басты бет",
    language: { label: "Тілді таңдау" },
    search: {
      label: "Мекемелерді іздеу",
      placeholder: "Мекеме, асхана немесе тағам іздеу",
      clear: "Іздеуді тазарту",
      found: (n) => `Табылды: ${n}`,
      emptyTitle: "Ештеңе табылмады",
      emptyText: (q) => `«${q}» сұранысы бойынша мекеме жоқ. Басқа атауды көріңіз.`,
      reset: "Іздеуді тазарту",
    },
    intro: {
      title: "Қарағанды мекемелері",
      text: "Сүйікті мекемеңіздің мәзірін Q1‑де ашыңыз.",
    },
    count: (n) => `${n} мекеме`,
    card: {
      pickup: "Алып кету",
      openMenu: "Мәзірді ашу",
      inQ1: "Q1‑де",
      unavailable: "Уақытша қолжетімсіз",
      menuUnavailable: "Мәзір қазір қолжетімсіз",
      address: "Мекенжай",
      promo: (p, pickup) => (pickup ? `Алып кетуге ${p}% жеңілдік` : `${p}% жеңілдік`),
      promoMax: (amount) => `макс. ${amount}`,
      rating: (score, count) => `Рейтинг: 5-тен ${score}${count ? `, ${count} пікір` : ""}`,
      noReviews: "Әзірге пікір жоқ",
    },
    states: {
      loading: "Мекемелер жүктелуде…",
      emptyTitle: "Әзірге мекемелер жоқ",
      emptyText: "Қарағанды мекемелері қосылғанда, олар осында пайда болады.",
      errorTitle: "Мекемелерді жүктеу мүмкін болмады",
      errorText: "Интернет байланысын тексеріп, қайталап көріңіз.",
      retry: "Қайталау",
    },
    footer: { documents: "Құжаттар", rights: "Барлық құқықтар қорғалған." },
    loader: { loading: "Жүктелуде", lines: ["Барлық мүмкіндік", "бір QR-кодта"] },
  },

  en: {
    meta: {
      title: "Q1 Pickup — places in Karaganda",
      description: "A catalog of places in Karaganda. Choose a place and open its menu in Q1.",
    },
    skip: "Skip to places",
    homeLabel: "Q1 Pickup and Delivery by Mind Technology — home",
    language: { label: "Choose language" },
    search: {
      label: "Search places",
      placeholder: "Search places, cuisines or dishes",
      clear: "Clear search",
      found: (n) => `Found: ${n}`,
      emptyTitle: "Nothing found",
      emptyText: (q) => `No places match “${q}”. Try another name.`,
      reset: "Clear search",
    },
    intro: {
      title: "Places in Karaganda",
      text: "Open the menu of your favourite place in Q1.",
    },
    count: (n) => `${n} ${n === 1 ? "place" : "places"}`,
    card: {
      pickup: "Pickup",
      openMenu: "Open menu",
      inQ1: "in Q1",
      unavailable: "Temporarily unavailable",
      menuUnavailable: "Menu is currently unavailable",
      address: "Address",
      promo: (p, pickup) => (pickup ? `${p}% off pickup` : `${p}% off`),
      promoMax: (amount) => `max ${amount}`,
      rating: (score, count) =>
        `Rated ${score} out of 5${count ? `, ${count} ${count === 1 ? "review" : "reviews"}` : ""}`,
      noReviews: "No reviews yet",
    },
    states: {
      loading: "Loading places…",
      emptyTitle: "No places yet",
      emptyText: "Places in Karaganda will appear here as soon as they join.",
      errorTitle: "Couldn’t load places",
      errorText: "Check your internet connection and try again.",
      retry: "Try again",
    },
    footer: { documents: "Documents", rights: "All rights reserved." },
    loader: { loading: "Loading", lines: ["Every service", "in one QR"] },
  },

  zh: {
    meta: {
      title: "Q1 自取 — 卡拉干达餐饮场所",
      description: "卡拉干达餐饮场所目录。选择店铺，在 Q1 中打开它的菜单。",
    },
    skip: "跳至店铺列表",
    homeLabel: "Q1 Pickup and Delivery by Mind Technology — 首页",
    language: { label: "选择语言" },
    search: {
      label: "搜索店铺",
      placeholder: "搜索店铺、菜系或菜品",
      clear: "清除搜索",
      found: (n) => `找到 ${n} 家`,
      emptyTitle: "未找到结果",
      emptyText: (q) => `没有与“${q}”匹配的店铺，请换个名称试试。`,
      reset: "清除搜索",
    },
    intro: {
      title: "卡拉干达餐饮场所",
      text: "在 Q1 中打开您喜爱的店铺菜单。",
    },
    count: (n) => `${n} 家店铺`,
    card: {
      pickup: "自取",
      openMenu: "打开菜单",
      inQ1: "Q1",
      unavailable: "暂时不可用",
      menuUnavailable: "菜单暂不可用",
      address: "地址",
      promo: (p, pickup) => (pickup ? `自取享 ${p}% 优惠` : `${p}% 优惠`),
      promoMax: (amount) => `最高 ${amount}`,
      rating: (score, count) => `评分 ${score}/5${count ? `，${count} 条评价` : ""}`,
      noReviews: "暂无评价",
    },
    states: {
      loading: "正在加载店铺…",
      emptyTitle: "暂无店铺",
      emptyText: "卡拉干达的店铺加入后将显示在这里。",
      errorTitle: "无法加载店铺",
      errorText: "请检查网络连接后重试。",
      retry: "重试",
    },
    footer: { documents: "文件", rights: "版权所有。" },
    loader: { loading: "加载中", lines: ["所有服务", "尽在一个二维码"] },
  },
};
