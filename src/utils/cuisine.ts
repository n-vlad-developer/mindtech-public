import { localize, type Locale, type LocalizedText } from "../i18n/locales";
const names: Record<string, [string, string, string, string]> = {
  европейская: ["Еуропалық", "Европейская", "European", "欧洲"],
  итальянская: ["Италиялық", "Итальянская", "Italian", "意大利"],
  азиатская: ["Азиялық", "Азиатская", "Asian", "亚洲"],
  японская: ["Жапон", "Японская", "Japanese", "日本"],
  китайская: ["Қытай", "Китайская", "Chinese", "中国"],
  казахская: ["Қазақ", "Казахская", "Kazakh", "哈萨克"],
  восточная: ["Шығыс", "Восточная", "Eastern", "东方"],
  грузинская: ["Грузин", "Грузинская", "Georgian", "格鲁吉亚"],
  русская: ["Орыс", "Русская", "Russian", "俄罗斯"],
  турецкая: ["Түрік", "Турецкая", "Turkish", "土耳其"],
};
export function cuisineLabel(value: LocalizedText | undefined, locale: Locale) {
  const raw = localize(value, locale)?.trim();
  if (!raw) return "";
  const base = raw.replace(/\s*(кухня|cuisine|асханасы|菜系)\s*$/i, "").trim();
  const translated = names[base.toLowerCase()]?.[{ kk: 0, ru: 1, en: 2, zh: 3 }[locale]] || base;
  return translated + { kk: " асханасы", ru: " кухня", en: " cuisine", zh: "菜系" }[locale];
}
