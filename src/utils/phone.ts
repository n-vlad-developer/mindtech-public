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
export function phoneCaret(formatted: string, count: number): number {
  if (count === 0) return formatted ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++)
    if (/\d/.test(formatted[i]) && ++seen === count) return i + 1;
  return formatted.length;
}
