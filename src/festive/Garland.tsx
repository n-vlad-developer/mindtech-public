import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { shatter } from "./burst";
import { Clodik } from "./Clodik";
import { useRepairs, type Bulb } from "./useRepairs";
import s from "./Garland.module.css";

/** Q1 lime first, then classic warm red, gold and icy blue. */
const COLORS = ["#cae213", "#ff5b4d", "#ffc23d", "#5cc3ff"];
const TOP = 4;

/** Even swags across the whole width: fewer, shallower and with fewer bulbs on a phone. */
function hang(width: number) {
  const phone = width < 768;
  const swags = Math.max(2, Math.round(width / (phone ? 190 : 290)));
  const perSwag = phone ? 4 : 6;
  const sag = phone ? 16 : 28;
  const step = width / swags;
  const bulbs: Bulb[] = [];
  let wire = `M0 ${TOP}`;
  for (let i = 0; i < swags; i++) {
    wire += ` Q${(i + 0.5) * step} ${TOP + sag * 2} ${(i + 1) * step} ${TOP}`;
    for (let j = 0; j < perSwag; j++) {
      const t = (j + 0.5) / perSwag;
      bulbs.push({
        x: (i + t) * step,
        y: TOP + sag * 4 * t * (1 - t),
        color: COLORS[bulbs.length % COLORS.length],
      });
    }
  }
  const hooks = Array.from({ length: swags + 1 }, (_, i) => i * step);
  return { wire, bulbs, hooks };
}

/** A garland under the header. The bulbs can be broken; Clodik comes and mends them. */
export function Garland() {
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Another number of bulbs (a rotated phone, a resized window) is a new garland, all lit.
  const count = width ? hang(width).bulbs.length : 0;
  return (
    <div ref={stage} className={s.stage}>
      {count > 0 && <Lights key={count} width={width} />}
    </div>
  );
}

function Lights({ width }: { width: number }) {
  const layer = useRef<HTMLDivElement>(null);
  const cook = useRef<HTMLDivElement>(null);
  const { wire, bulbs, hooks } = useMemo(() => hang(width), [width]);
  const { broken, say, breakBulb } = useRepairs(layer, cook, bulbs, width);

  const hit = (index: number) => {
    const { x, y, color } = bulbs[index];
    if (broken.has(index) || !layer.current) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      shatter(layer.current, x, y + 14, color);
    breakBulb(index);
  };

  return (
    <div ref={layer} className={s.layer}>
      <svg className={s.wire} width={width} height={90}>
        <path d={wire} />
        {hooks.map((x) => (
          <ellipse key={x} cx={x} cy={0} rx={15} ry={6} />
        ))}
      </svg>
      {bulbs.map(({ x, y, color }, i) => (
        <span
          key={i}
          className={s.bulb}
          data-bulb={broken.has(i) ? "broken" : "lit"}
          style={
            { left: x, top: y, "--bulb": color, "--delay": `${(i % 4) * -0.7}s` } as CSSProperties
          }
          onClick={() => hit(i)}
        >
          <span className={s.hang}>
            <span className={s.glow} />
            <svg viewBox="0 0 20 32">
              {broken.has(i) ? (
                <>
                  <path className={s.stub} d="M5 9h10l1 5-2.5-1.5L11 17l-2-4-2.5 3L4 13z" />
                  <path className={s.filament} d="M8 9v4l2-2 2 2V9" />
                </>
              ) : (
                <>
                  <path
                    className={s.glass}
                    d="M6 8h8c1 4 4 6 4 11 0 6-5 9-8 12-3-3-8-6-8-12C2 14 5 12 6 8z"
                  />
                  <path className={s.shine} d="M6.5 13C5 15.500 4.500 18 5 21" />
                </>
              )}
              <path className={s.socket} d="M5.500 0h9v9h-9z" />
              <path className={s.thread} d="M5.500 3h9M5.500 6h9" />
            </svg>
          </span>
        </span>
      ))}
      <div ref={cook} className={s.cook}>
        <Clodik say={say} />
      </div>
    </div>
  );
}
