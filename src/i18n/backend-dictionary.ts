import type { Locale } from "./locales";
// Local, versioned translations of public menu content. Never translate guest input.
export const backendDictionary: readonly (readonly [string, string, string, string])[] = [
  ["Основное меню", "Негізгі мәзір", "Main menu", "主菜单"],
  ["Японская кухня", "Жапон асханасы", "Japanese cuisine", "日本菜系"],
  ["Барное меню", "Бар мәзірі", "Bar menu", "酒水单"],
  ["Винная карта", "Шарап картасы", "Wine list", "葡萄酒单"],
  ["Завтраки", "Таңғы ас", "Breakfast", "早餐"],
  ["Холодные закуски", "Салқын тіскебасарлар", "Cold starters", "冷盘"],
  ["Горячие закуски", "Ыстық тіскебасарлар", "Hot starters", "热前菜"],
  ["Закуски", "Тіскебасарлар", "Starters", "前菜"],
  ["Салаты", "Салаттар", "Salads", "沙拉"],
  ["Супы", "Сорпалар", "Soups", "汤"],
  ["Горячие блюда", "Ыстық тағамдар", "Main courses", "主菜"],
  ["Основные блюда", "Негізгі тағамдар", "Main courses", "主菜"],
  ["Гарниры", "Гарнирлер", "Side dishes", "配菜"],
  ["Десерты", "Десерттер", "Desserts", "甜点"],
  ["Напитки", "Сусындар", "Drinks", "饮品"],
  ["Кофе", "Кофе", "Coffee", "咖啡"],
  ["Чай", "Шай", "Tea", "茶"],
  ["Лимонады", "Лимонадтар", "Lemonades", "柠檬饮品"],
  ["Соки", "Шырындар", "Juices", "果汁"],
  ["Коктейли", "Коктейльдер", "Cocktails", "鸡尾酒"],
  ["Пицца", "Пицца", "Pizza", "披萨"],
  ["Паста", "Паста", "Pasta", "意大利面"],
  ["Бургеры", "Бургерлер", "Burgers", "汉堡"],
  ["Стейки", "Стейктер", "Steaks", "牛排"],
  ["Суши", "Суши", "Sushi", "寿司"],
  ["Роллы", "Роллдар", "Rolls", "寿司卷"],
  ["Соусы", "Тұздықтар", "Sauces", "酱料"],
  ["Добавки", "Қоспалар", "Extras", "加料"],
  ["Латте", "Латте", "Latte", "拿铁"],
  ["Капучино", "Капучино", "Cappuccino", "卡布奇诺"],
  ["Американо", "Американо", "Americano", "美式咖啡"],
  ["Эспрессо", "Эспрессо", "Espresso", "浓缩咖啡"],
  ["Флэт уайт", "Флэт уайт", "Flat white", "馥芮白"],
  ["Раф", "Раф", "Raf coffee", "拉夫咖啡"],
  ["Без сахара", "Қантсыз", "No sugar", "无糖"],
  ["Острое", "Ащы", "Spicy", "辣"],
  ["Вегетарианское", "Вегетариандық", "Vegetarian", "素食"],
  ["Горячее", "Ыстық тағамдар", "Main courses", "主菜"],
  ["Советуем", "Ұсынамыз", "Recommended", "推荐"],
  ["Лёгкий выбор", "Жеңіл таңдау", "Light choice", "轻食之选"],
  ["Хит", "Танымал", "Bestseller", "热销"],
  ["Основной", "Негізгі", "Main hall", "主厅"],
  [
    "Паштет из куриной грудки с мини-баурсаками и красной икрой",
    "Шағын бауырсақтар мен қызыл уылдырық қосылған тауық төсінің паштеті",
    "Chicken breast pâté with mini baursaks and red caviar",
    "鸡胸肉酱配迷你包尔萨克和红鱼子酱",
  ],
  [
    "Ростбиф с соусом тоннато",
    "Тоннато тұздығы қосылған ростбиф",
    "Roast beef with tonnato sauce",
    "烤牛肉配金枪鱼酱",
  ],
];
const normalize = (text: string) =>
  text.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru").replace(/ё/g, "е");
const lookup = new Map<string, readonly [string, string, string, string]>();
for (const row of backendDictionary) for (const value of row) lookup.set(normalize(value), row);
export function translateBackendText(source: string, locale: Locale): string {
  return lookup.get(normalize(source))?.[{ ru: 0, kk: 1, en: 2, zh: 3 }[locale]] ?? source;
}
