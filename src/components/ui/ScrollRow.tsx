import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import s from "./ScrollRow.module.css";

/**
 * Horizontal row that shows it can be scrolled: fading edges, ‹ › buttons on devices
 * with a mouse, and the pressed item kept in view.
 */
export function ScrollRow({
  children,
  className,
  label,
  backLabel,
  forwardLabel,
  activeKey,
}: {
  children: ReactNode;
  /** Class of the scrolling element itself (layout of the items). */
  className?: string;
  label: string;
  backLabel: string;
  forwardLabel: string;
  /** Changes when the selected item changes, to scroll it into view. */
  activeKey?: unknown;
}) {
  const row = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ back: false, forward: false });
  const update = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setEdges({
      back: el.scrollLeft > 4,
      forward: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update, children]);

  useEffect(() => {
    // Horizontal only: scrollIntoView would also scroll the page to the row on load.
    const el = row.current;
    const item = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !item) return;
    const start = item.offsetLeft - el.offsetLeft;
    const end = start + item.offsetWidth;
    if (start < el.scrollLeft) el.scrollTo({ left: start - 24 });
    else if (end > el.scrollLeft + el.clientWidth) el.scrollTo({ left: end - el.clientWidth + 24 });
  }, [activeKey]);

  const scroll = (direction: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.7,
      behavior: reduce ? "instant" : "smooth",
    });
  };

  return (
    <div className={s.wrap} data-back={edges.back} data-forward={edges.forward}>
      <nav ref={row} className={className} aria-label={label} onScroll={update}>
        {children}
      </nav>
      <button
        type="button"
        className={`${s.arrow} ${s.back}`}
        aria-label={backLabel}
        tabIndex={-1}
        onClick={() => scroll(-1)}
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        className={`${s.arrow} ${s.forward}`}
        aria-label={forwardLabel}
        tabIndex={-1}
        onClick={() => scroll(1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
