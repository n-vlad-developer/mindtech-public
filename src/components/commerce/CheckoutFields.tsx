import { formatPhone, phoneDigits, phoneCaret } from "../../utils/phone";
import { useState } from "react";
import { useText } from "../../i18n/runtime";
import s from "./Commerce.module.css";
export function Consent({
  checked,
  onChange,
}: {
  checked?: boolean;
  onChange?: (v: boolean) => void;
}) {
  const tr = useText();
  return (
    <div className={s.consent}>
      <label>
        <input
          type="checkbox"
          required
          checked={checked}
          onChange={(e) => onChange?.(e.target.checked)}
        />
        <span>
          {tr(
            "Я даю согласие на сбор и обработку моих персональных данных сервисом Q1, а также на предоставление указанных мной данных уполномоченным сотрудникам соответствующего заведения для рассмотрения моего обращения и обратной связи со мной. Я ознакомился(ась) с",
          )}{" "}
          <a
            href="https://mindtech.kz/ru/documents/personal_data_consent-q1/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {tr("Согласием на сбор и обработку персональных данных")}
          </a>{" "}
          {tr("и")}{" "}
          <a
            href="https://mindtech.kz/ru/documents/privacy_policy_q1/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {tr("Политикой конфиденциальности")}
          </a>{" "}
          Q1.
        </span>
      </label>
    </div>
  );
}
export function ContactFields() {
  const [digits, setDigits] = useState("");
  const tr = useText();
  return (
    <>
      <label>
        {tr("Ваше имя")}
        <input name="name" autoComplete="given-name" required maxLength={120} pattern=".*\S.*" />
      </label>
      <label>
        {tr("Телефон")}
        <span className={s.phoneField}>
          <b>+7</b>
          <input
            type="tel"
            aria-label={tr("Телефон")}
            autoComplete="tel-national"
            required
            inputMode="tel"
            pattern={String.raw`\([0-9]{3}\) [0-9]{3} [0-9]{2}\-[0-9]{2}`}
            placeholder="(777) 890 88-77"
            value={formatPhone(digits)}
            onChange={(e) => {
              const input = e.currentTarget;
              const raw = input.value;
              const rawDigits = raw.replace(/\D/g, "");
              const prefix = rawDigits.length > 10 && /^[78]/.test(rawDigits) ? 1 : 0;
              const count = Math.max(
                0,
                raw.slice(0, input.selectionStart ?? raw.length).replace(/\D/g, "").length - prefix,
              );
              const next = phoneDigits(raw);
              const formatted = formatPhone(next);
              setDigits(next);
              input.value = formatted;
              const caret = phoneCaret(formatted, count);
              input.setSelectionRange(caret, caret);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Backspace" && e.key !== "Delete") return;
              const input = e.currentTarget;
              if (input.selectionStart !== input.selectionEnd) return;
              const count = input.value
                .slice(0, input.selectionStart ?? 0)
                .replace(/\D/g, "").length;
              const index = e.key === "Backspace" ? count - 1 : count;
              e.preventDefault();
              if (index < 0 || index >= digits.length) return;
              const next = digits.slice(0, index) + digits.slice(index + 1);
              const formatted = formatPhone(next);
              setDigits(next);
              input.value = formatted;
              const caret = phoneCaret(formatted, index);
              input.setSelectionRange(caret, caret);
            }}
          />
        </span>
        <input type="hidden" name="phone" value={"+7" + digits} />
      </label>
    </>
  );
}
