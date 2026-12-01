import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useI18n } from "../../i18n/context";
import { useT } from "../../i18n/strings";
import { LOCALES } from "../../i18n/locales";
import s from "./LanguageSelect.module.css";

const FLAGS = { kk: "kz", ru: "ru", en: "gb", zh: "cn" } as const;

/** Language menu modelled on Q1 LanguageSelect (guest.mindtech.kz), extended with Chinese. */
export function LanguageSelect() {
  const { locale, setLocale } = useI18n();
  const tr = useT();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const current = LOCALES.find((item) => item.code === locale) ?? LOCALES[0];

  useEffect(() => {
    if (!open) return;
    const selected = LOCALES.findIndex((item) => item.code === locale);
    itemRefs.current[Math.max(selected, 0)]?.focus();

    const close = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open, locale]);

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (next: number) => {
      event.preventDefault();
      items[(next + items.length) % items.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(items.length - 1);
    else if (event.key === "Tab") setOpen(false);
  };

  return (
    <div
      className={s.root}
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={s.trigger}
        aria-label={`${tr("Выбрать язык")}: ${current.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <img
          className={s.flag}
          src={"/flags/" + FLAGS[current.code] + ".svg"}
          alt=""
          width={24}
          height={17}
        />
        <span>{current.short}</span>
        <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
      </button>

      {open && (
        <div
          className={s.menu}
          id={menuId}
          role="menu"
          aria-label={tr("Выбрать язык")}
          onKeyDown={onMenuKeyDown}
        >
          {LOCALES.map((item, index) => (
            <button
              key={item.code}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={item.code === locale}
              aria-label={item.name}
              lang={item.htmlLang}
              className={s.item}
              onClick={() => {
                setLocale(item.code);
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <img
                className={s.flag}
                src={"/flags/" + FLAGS[item.code] + ".svg"}
                alt=""
                width={24}
                height={17}
              />
              <span>{item.short}</span>
              {item.code === locale && <Check size={15} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
