export type Locale = "ru" | "kk" | "en" | "zh";

export interface LocaleInfo {
  code: Locale;
  /** Native name shown in the language menu (ru/kk/en as in Q1 LanguageSelect). */
  name: string;
  /** Compact label for narrow screens. */
  short: string;
  /** Value for <html lang>. */
  htmlLang: string;
  /** Locale for numbers and money (browsers lack full Kazakh data, ru-KZ matches its format). */
  numberLocale: string;
}

export const LOCALES: readonly LocaleInfo[] = [
  { code: "kk", name: "Қазақша", short: "kz", htmlLang: "kk", numberLocale: "ru-KZ" },
  { code: "ru", name: "Русский", short: "ru", htmlLang: "ru", numberLocale: "ru-RU" },
  { code: "en", name: "English", short: "en", htmlLang: "en", numberLocale: "en-US" },
  { code: "zh", name: "中文", short: "中文", htmlLang: "zh-Hans", numberLocale: "zh-CN" },
];

export const DEFAULT_LOCALE: Locale = "ru";

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && LOCALES.some((locale) => locale.code === value);

/** Text that may come in several languages (falls back to Russian, then to any value). */
export type LocalizedText = string | Partial<Record<Locale, string>>;

export function localize(value: LocalizedText | undefined, locale: Locale): string | undefined {
  if (value === undefined || typeof value === "string") return value;
  return value[locale] ?? value[DEFAULT_LOCALE] ?? Object.values(value).find(Boolean);
}

/** All language variants of a value — used by search so any language matches. */
export function allVariants(value: LocalizedText | undefined): string[] {
  if (value === undefined) return [];
  return typeof value === "string" ? [value] : Object.values(value).filter(Boolean);
}
