import { useI18n } from "./context";
import { LOCALES } from "./locales";

/** Formats money in the current language (narrow ₸ symbol, up to 2 decimals). */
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
