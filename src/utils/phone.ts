/** The +7 prefix is rendered separately; the API receives unformatted digits. */
export function phoneDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  return (digits.length > 10 && /^[78]/.test(digits) ? digits.slice(1) : digits).slice(0, 10);
}
export function formatPhone(digits: string): string {
  if (!digits) return "";
  let result = "(" + digits.slice(0, 3);
  if (digits.length > 3) result += ") " + digits.slice(3, 6);
  if (digits.length > 6) result += " " + digits.slice(6, 8);
  if (digits.length > 8) result += "-" + digits.slice(8, 10);
  return result;
}
/**
 * Digits after one edit of the phone field, and how many of them stand before the caret.
 * `raw` is the field's new text, `caret` the caret in it, `typed` the one key typed
 * (null for paste, autofill or deletion).
 *
 * A typed digit never moves the others: in a full number it is ignored, so a slip of the
 * finger cannot shift every digit. The country code typed into an empty field (8, or 7
 * right after "+") is dropped, as the +7 is already shown. Pasted or autofilled text may
 * carry +7 or 8 in front of ten digits: those are cut by phoneDigits.
 */
export function phoneEdit(
  prev: string,
  raw: string,
  caret: number,
  typed: string | null,
  afterPlus = false,
): { digits: string; count: number } {
  const all = raw.replace(/\D/g, "");
  const before = raw.slice(0, caret).replace(/\D/g, "").length;
  if (typed !== null && /^\d$/.test(typed)) {
    if (all.length > 10) return { digits: prev, count: Math.max(0, before - 1) };
    if (!prev && (typed === "8" || (afterPlus && typed === "7"))) return { digits: "", count: 0 };
    return { digits: all, count: before };
  }
  const prefix = all.length > 10 && /^[78]/.test(all) ? 1 : 0;
  return { digits: phoneDigits(raw), count: Math.max(0, before - prefix) };
}
export function phoneCaret(formatted: string, count: number): number {
  if (count === 0) return formatted ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++)
    if (/\d/.test(formatted[i]) && ++seen === count) return i + 1;
  return formatted.length;
}
