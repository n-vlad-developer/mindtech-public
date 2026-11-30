import { useI18n } from "./context";
import type { Locale } from "./locales";
import { LOCALES } from "./locales";

// Russian source keys; every entry includes Kazakh, English and Chinese.
const copy: Record<string, readonly [string, string, string]> = {
  Самовывоз: ["Өзімен алып кету", "Pickup", "自取"],
  Корзина: ["Себет", "Cart", "购物车"],
  "Здесь будет что-то вкусное": [
    "Мұнда дәмді тағамдар болады",
    "Something delicious belongs here",
    "这里将装满美味",
  ],
  "Выбрать блюда": ["Тағамдарды таңдау", "Choose dishes", "选择菜品"],
  "Назад к корзине": ["Себетке оралу", "Back to cart", "返回购物车"],
  "Ваше имя": ["Атыңыз", "Your name", "您的姓名"],
  Телефон: ["Телефон", "Phone number", "电话号码"],
  "Как можно скорее": ["Мүмкіндігінше тезірек", "As soon as possible", "尽快"],
  "Через 30 минут": ["30 минуттан кейін", "In 30 minutes", "30分钟后"],
  "Через 1 час": ["1 сағаттан кейін", "In 1 hour", "1小时后"],
  "ВАШ ЗАКАЗ ИЗ": ["ТАПСЫРЫС БЕРЕТІН МЕКЕМЕ", "YOUR ORDER FROM", "您的订单来自"],
  "Очистить корзину": ["Себетті тазарту", "Clear cart", "清空购物车"],
  "Добавить ещё блюда": ["Тағы тағам қосу", "Add more dishes", "添加更多菜品"],
  "Пожелания к заказу": ["Тапсырысқа қатысты өтініштер", "Order notes", "订单备注"],
  "Например, без лука": ["Мысалы, пиязсыз", "For example, no onions", "例如：不要洋葱"],
  Блюда: ["Тағамдар", "Dishes", "菜品"],
  "Скидка на самовывоз": ["Өзімен алып кетуге жеңілдік", "Pickup discount", "自取优惠"],
  Итого: ["Барлығы", "Total", "合计"],
  "К оформлению": ["Рәсімдеуге өту", "Checkout", "去结账"],
  Закрыть: ["Жабу", "Close", "关闭"],
  Добавить: ["Қосу", "Add", "添加"],
  Убрать: ["Алып тастау", "Remove", "减少"],
  "Найти блюдо в меню": ["Мәзірден тағам іздеу", "Search the menu", "搜索菜单"],
  "Поиск блюд": ["Тағамдарды іздеу", "Search dishes", "搜索菜品"],
  "Все заведения": ["Барлық мекемелер", "All restaurants", "所有餐厅"],
  "Только самовывоз": ["Тек өзімен алып кету", "Pickup only", "仅限自取"],
  "на всё меню": ["бүкіл мәзірге", "off the entire menu", "全菜单优惠"],
  "Меню заведения": ["Мекеме мәзірі", "Restaurant menu", "餐厅菜单"],
  "ВЫБИРАЙТЕ ВКУСНОЕ": ["ДӘМДІСІН ТАҢДАҢЫЗ", "FIND YOUR FAVOURITES", "挑选您的美味"],
  Меню: ["Мәзір", "Menu", "菜单"],
  Повторить: ["Қайталау", "Try again", "重试"],
  "Загружаем меню…": ["Мәзір жүктелуде…", "Loading menu…", "正在加载菜单…"],
  "Категории меню": ["Мәзір санаттары", "Menu categories", "菜单分类"],
  "Блюда не найдены": ["Тағамдар табылмады", "No dishes found", "未找到菜品"],
  "Попробуйте другой запрос или категорию.": [
    "Басқа сұранысты немесе санатты көріңіз.",
    "Try another search or category.",
    "请尝试其他关键词或分类。",
  ],
  Горячее: ["Ыстық тағамдар", "Main courses", "主菜"],
  Салаты: ["Салаттар", "Salads", "沙拉"],
  Пицца: ["Пицца", "Pizza", "披萨"],
  Напитки: ["Сусындар", "Drinks", "饮品"],
  Капучино: ["Капучино", "Cappuccino", "卡布奇诺"],
  Советуем: ["Ұсынамыз", "Recommended", "推荐"],
  "Лёгкий выбор": ["Жеңіл таңдау", "Light choice", "轻食之选"],
  Хит: ["Танымал", "Bestseller", "热销"],
};
export function translateCommerce(source: string, locale: Locale): string {
  if (locale === "ru") return source;
  return copy[source]?.[({ kk: 0, en: 1, zh: 2 } as const)[locale]] ?? source;
}
export function useCommerceText() {
  const { locale } = useI18n();
  return (source: string) => translateCommerce(source, locale);
}
export function useMoney() {
  const { locale } = useI18n();
  const numberLocale = LOCALES.find((item) => item.code === locale)!.numberLocale;
  return (value: number, currency = "KZT") =>
    new Intl.NumberFormat(numberLocale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
}
