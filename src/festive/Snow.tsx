import { useEffect, useRef } from "react";
import s from "./Snow.module.css";

interface Flake {
  x: number;
  y: number;
  /** 0 — far, small and slow; 1 — close, large and fast. */
  depth: number;
  phase: number;
  spin: number;
  crystal: boolean;
}

const MAX_FLAKES = 110;
/** One flake per this many square pixels, so a phone draws far fewer than a desktop. */
const AREA_PER_FLAKE = 9000;

const newFlake = (w: number, h: number): Flake => {
  const depth = Math.random();
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    depth,
    phase: Math.random() * Math.PI * 2,
    spin: Math.random() - 0.5,
    crystal: depth > 0.55 && Math.random() < 0.22,
  };
};

function drawCrystal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number) {
  ctx.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    const a = turn + (arm * Math.PI) / 3;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    ctx.moveTo(x, y);
    ctx.lineTo(x + cos * r, y + sin * r);
    for (const side of [-0.7, 0.7]) {
      ctx.moveTo(x + cos * r * 0.55, y + sin * r * 0.55);
      ctx.lineTo(
        x + cos * r * 0.55 + Math.cos(a + side) * r * 0.38,
        y + sin * r * 0.55 + Math.sin(a + side) * r * 0.38,
      );
    }
  }
  ctx.stroke();
}

/** Falling snow over the page; never catches taps, and dialogs (top layer) stay clear of it. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    const flakes: Flake[] = [];
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = "round";
      const count = Math.min(MAX_FLAKES, Math.round((w * h) / AREA_PER_FLAKE));
      while (flakes.length < count) flakes.push(newFlake(w, h));
      flakes.length = count;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    let last = performance.now();
    let scroll = window.scrollY;
    const draw = (time: number) => {
      // After a pause (background tab) the snow goes on from where it was.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      // Close flakes follow the page a little when it scrolls: the snow gets depth.
      const scrolled = Math.max(-60, Math.min(60, window.scrollY - scroll));
      scroll = window.scrollY;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ctx.strokeStyle = "#eaf4ff";
      for (const f of flakes) {
        f.phase += dt * (0.5 + f.depth * 0.6);
        f.x += (Math.sin(f.phase) * 14 + 6) * dt * (0.5 + f.depth);
        f.y += (20 + f.depth * 42) * dt - scrolled * f.depth * 0.3;
        const edge = 10;
        if (f.y > h + edge) {
          f.y = -edge;
          f.x = Math.random() * w;
        } else if (f.y < -edge) f.y = h + edge;
        if (f.x > w + edge) f.x = -edge;
        else if (f.x < -edge) f.x = w + edge;
        ctx.globalAlpha = 0.22 + f.depth * 0.5;
        if (f.crystal) {
          ctx.lineWidth = 0.9;
          drawCrystal(ctx, f.x, f.y, 3.5 + f.depth * 3.5, f.phase * f.spin);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, 0.7 + f.depth * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  return <canvas ref={ref} className={s.snow} />;
}
