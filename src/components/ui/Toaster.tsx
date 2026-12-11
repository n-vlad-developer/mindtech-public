import { CircleAlert, CircleCheck, CircleX, Info, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useT } from "../../i18n/strings";
import { DIALOG_OPENED, subscribeToasts, type ToastItem } from "../../services/toast";
import s from "./Toaster.module.css";

const LIFETIME = { success: 4500, info: 5500, neutral: 4500, error: 8000 };
const ICONS = { success: CircleCheck, info: Info, neutral: CircleX, error: CircleAlert };
const MAX = 3;
const LEAVE_MS = 240;

type Timer = { handle: number; left: number; since: number };
type Shown = ToastItem & { leaving?: boolean };

/** The top layer (popover) keeps notices above open dialogs; older browsers show them inline. */
const supportsPopover = () =>
  typeof HTMLElement !== "undefined" && "showPopover" in HTMLElement.prototype;

/**
 * Stack of notices: bottom right on a computer, full width at the top on a phone (where they
 * cover neither the floating cart button nor dialog actions). The bar at the bottom shows how long a notice stays; hovering
 * pauses it so it can be read in peace. Screen readers hear the text through a live region.
 */
export function Toaster() {
  const tr = useT();
  const [items, setItems] = useState<Shown[]>([]);
  /** Notices whose picture failed to load fall back to the icon. */
  const [broken, setBroken] = useState<number[]>([]);
  const timers = useRef(new Map<number, Timer>());
  const shown = useRef<ToastItem[]>([]);
  const stack = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const all = timers.current;
    const unsubscribe = subscribeToasts((item) => {
      // Same key: the new notice takes the old one's place without a leave animation.
      const same = shown.current.find((other) => item.key && other.key === item.key);
      if (same) remove(same.id);
      shown.current = [...shown.current, item];
      while (shown.current.length > MAX) dismiss(shown.current[0].id);
      setItems((list) => [...list.filter((other) => other.id !== same?.id), item]);
      start(item.id, item.duration ?? LIFETIME[item.tone]);
    });
    return () => {
      unsubscribe();
      all.forEach((timer) => window.clearTimeout(timer.handle));
      all.clear();
    };
    // Timers live in refs; the subscription is made once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Each new notice and each dialog that opens re-enters the top layer, so notices stay on top.
  const visible = items.length > 0;
  useLayoutEffect(() => {
    const el = stack.current;
    if (!el || !supportsPopover()) return;
    const raise = () => {
      if (!visible) return;
      try {
        if (el.matches(":popover-open")) el.hidePopover();
        el.showPopover();
      } catch {
        /* Not connected yet. */
      }
    };
    if (visible) raise();
    else if (el.matches(":popover-open")) el.hidePopover();
    window.addEventListener(DIALOG_OPENED, raise);
    return () => window.removeEventListener(DIALOG_OPENED, raise);
  }, [visible, items.length]);

  const latest = items.filter((item) => !item.leaving).at(-1);
  const spoken = latest
    ? [tr(latest.title, latest.params), latest.text && tr(latest.text, latest.params)]
        .filter(Boolean)
        .join(". ")
    : "";

  function start(id: number, left: number) {
    timers.current.set(id, {
      handle: window.setTimeout(() => dismiss(id), left),
      left,
      since: Date.now(),
    });
  }
  function stop(id: number) {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer.handle);
    timers.current.delete(id);
  }
  function remove(id: number) {
    stop(id);
    shown.current = shown.current.filter((item) => item.id !== id);
  }
  function dismiss(id: number) {
    remove(id);
    setItems((list) => list.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
    window.setTimeout(() => setItems((list) => list.filter((item) => item.id !== id)), LEAVE_MS);
  }
  function pause(id: number) {
    const timer = timers.current.get(id);
    if (!timer) return;
    window.clearTimeout(timer.handle);
    timer.left = Math.max(800, timer.left - (Date.now() - timer.since));
  }
  function resume(id: number) {
    const timer = timers.current.get(id);
    if (timer) start(id, timer.left);
  }

  return (
    <>
      <div
        ref={stack}
        className={s.toaster}
        popover={supportsPopover() ? "manual" : undefined}
        data-inline={supportsPopover() ? undefined : ""}
      >
        {items.map((item) => {
          const Icon = ICONS[item.tone];
          const life = item.duration ?? LIFETIME[item.tone];
          const image = item.image && !broken.includes(item.id) ? item.image : "";
          return (
            <div
              key={item.id}
              className={s.toast}
              data-tone={item.tone}
              data-image={image ? "" : undefined}
              data-action={item.action ? "" : undefined}
              data-leaving={item.leaving ? "" : undefined}
              style={{ "--toast-life": `${life}ms` } as CSSProperties}
              onPointerEnter={(event) => event.pointerType === "mouse" && pause(item.id)}
              onPointerLeave={(event) => event.pointerType === "mouse" && resume(item.id)}
            >
              <span className={s.icon} aria-hidden="true">
                {image ? (
                  <>
                    <img
                      src={image}
                      alt=""
                      onError={() => setBroken((list) => [...list.slice(-20), item.id])}
                    />
                    <span className={s.badge}>
                      <Icon size={13} strokeWidth={2.6} />
                    </span>
                  </>
                ) : (
                  <Icon size={21} strokeWidth={2.2} />
                )}
              </span>
              <div className={s.body}>
                <strong>{tr(item.title, item.params)}</strong>
                {item.text && <span>{tr(item.text, item.params)}</span>}
              </div>
              {item.action && (
                <button
                  type="button"
                  className={s.action}
                  onClick={() => {
                    item.action?.run();
                    dismiss(item.id);
                  }}
                >
                  {tr(item.action.label)}
                </button>
              )}
              <button
                type="button"
                className={s.close}
                aria-label={tr("Скрыть уведомление")}
                onClick={() => dismiss(item.id)}
              >
                <X size={15} />
              </button>
              <span className={s.timer} aria-hidden="true" />
            </div>
          );
        })}
      </div>
      <div className="visually-hidden" role="status" aria-live="polite">
        {spoken}
      </div>
    </>
  );
}
