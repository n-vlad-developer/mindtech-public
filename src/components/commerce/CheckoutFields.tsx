import { formatPhone, phoneCaret, phoneEdit } from "../../utils/phone";
import { useRef, useState } from "react";
import { useT } from "../../i18n/strings";
import s from "./Commerce.module.css";
export function Consent({
  checked,
  onChange,
}: {
  checked?: boolean;
  onChange?: (v: boolean) => void;
}) {
  const tr = useT();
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
  // "+" typed into the empty field: the 7 that follows is the country code.
  const plus = useRef(false);
  const tr = useT();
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
            pattern={String.raw`\([0-9]{3}\) [0-9]{3} [0-9]{2}-[0-9]{2}`}
            placeholder="(777) 890 88-77"
            value={formatPhone(digits)}
            onChange={(e) => {
              const input = e.currentTarget;
              const raw = input.value;
              const event = e.nativeEvent as InputEvent;
              const typed =
                event.inputType === "insertText" && event.data?.length === 1 ? event.data : null;
              const { digits: next, count } = phoneEdit(
                digits,
                raw,
                input.selectionStart ?? raw.length,
                typed,
                plus.current,
              );
              plus.current = typed === "+" && !next;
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
