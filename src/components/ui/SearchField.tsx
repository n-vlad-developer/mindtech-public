import { useCommerceText } from "../../i18n/commerce";
import { Search, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n/context";
import s from "./SearchField.module.css";
interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}
export function SearchField({ value, onChange, className }: SearchFieldProps) {
  const tr = useCommerceText();
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  // "/" focuses the search, as on most catalog sites (ignored while typing elsewhere).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form
      role="search"
      className={`${s.field} ${className ?? ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        inputRef.current?.blur();
      }}
    >
      <Search className={s.icon} size={18} strokeWidth={2} aria-hidden="true" />
      <input
        ref={inputRef}
        className={s.input}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        maxLength={200}
        placeholder={
          window.location.pathname !== "/" || window.location.hash.startsWith("#/restaurant/")
            ? tr("Найти блюдо в меню")
            : t.search.placeholder
        }
        aria-label={
          window.location.pathname !== "/" || window.location.hash.startsWith("#/restaurant/")
            ? tr("Поиск блюд")
            : t.search.label
        }
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
      />
      {value && (
        <button
          type="button"
          className={s.clear}
          aria-label={t.search.clear}
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <X size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
