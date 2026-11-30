import { createContext, useContext } from "react";
import type { Locale, LocalizedText } from "./locales";
import type { Messages } from "./translations";

export interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
  /** Resolves multilingual data (e.g. venue fields) for the current language. */
  l: (value: LocalizedText | undefined) => string | undefined;
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <LanguageProvider>");
  return value;
}
