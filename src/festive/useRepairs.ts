import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { TextKey } from "../i18n/strings";
import { sparkle } from "./burst";

/** A bulb on the wire: the centre and the bottom of its socket, in pixels of the garland. */
export interface Bulb {
  x: number;
  y: number;
  color: string;
}

export interface Speech {
  text: TextKey;
  side: "left" | "right";
}

const SPEED = 330; // px per second
/** The first bulb stays dark for a moment before the cook hears about it. */
const NOTICE_MS = 900;
const OFFSTAGE = 90;

/**
 * Broken bulbs and the shift of Clodik: he runs in from the nearest edge, mends every broken
 * bulb one by one (the closest first, including those broken meanwhile), rejoices and leaves.
 * With reduced motion he appears next to the bulb instead of running and climbing.
 */
export function useRepairs(
  stage: RefObject<HTMLElement | null>,
  cook: RefObject<HTMLElement | null>,
  bulbs: readonly Bulb[],
  width: number,
) {
  const [broken, setBroken] = useState<ReadonlySet<number>>(() => new Set());
  const [say, setSay] = useState<Speech | null>(null);
  const scene = useRef({ bulbs, width });
  useEffect(() => {
    scene.current = { bulbs, width };
  }, [bulbs, width]);
  const worker = useRef<{ call: (index: number) => void } | null>(null);

  useEffect(() => {
    const host = stage.current;
    const actor = cook.current;
    const figure = actor?.querySelector<HTMLElement>("[data-figure]");
    if (!host || !actor || !figure) return;

    const queue = new Set<number>();
    const running = new Set<Animation>();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;
    let busy = false;
    let onStage = false;
    let x = 0;
    let height = 0;

    // Every step goes through here, so leaving the page stops the whole scene at once.
    const play = async (el: HTMLElement, to: Keyframe, options: KeyframeAnimationOptions) => {
      const animation = el.animate([to], { fill: "forwards", ...options });
      running.add(animation);
      try {
        await animation.finished;
      } finally {
        running.delete(animation);
      }
      Object.assign(el.style, to);
      animation.cancel();
    };
    const wait = (ms: number) => play(host, {}, { duration: ms });
    const pose = (name: "run" | "climb" | "fix" | "cheer") => {
      actor.dataset.pose = name;
    };
    const speak = (text: TextKey) =>
      setSay({ text, side: x < scene.current.width / 2 ? "right" : "left" });

    const runTo = async (target: number) => {
      const distance = Math.abs(target - x);
      if (distance < 1) return;
      actor.dataset.dir = target > x ? "right" : "left";
      pose("run");
      if (calm) {
        await play(actor, { opacity: "0" }, { duration: 200 });
        actor.style.transform = `translateX(${target}px)`;
        await play(actor, { opacity: "1" }, { duration: 200 });
      } else {
        await play(
          actor,
          { transform: `translateX(${target}px)` },
          { duration: (distance / SPEED) * 1000, easing: "linear" },
        );
      }
      x = target;
    };
    const climbTo = async (target: number) => {
      pose("climb");
      await play(
        figure,
        { transform: `translateY(${-target}px)` },
        { duration: calm ? 0 : 120 + Math.abs(target - height) * 9, easing: "linear" },
      );
      height = target;
    };

    const mend = async (index: number) => {
      const bulb = scene.current.bulbs[index];
      if (!bulb) return;
      const size = figure.offsetHeight;
      const reach = size * 0.36; // from his middle to the raised hand
      // Stand on the side he comes from, unless that is beyond the edge of the screen.
      const edge = size / 2 + 4;
      let from = x < bulb.x ? -1 : 1;
      if (bulb.x + from * reach < edge) from = 1;
      if (bulb.x + from * reach > scene.current.width - edge) from = -1;
      await runTo(bulb.x + from * reach);
      actor.dataset.dir = from < 0 ? "right" : "left";
      actor.dataset.ladder = "up";
      pose("climb");
      await wait(280);
      // The feet are on the floor (the actor's origin); the hand has to get to the glass.
      const floor = actor.offsetTop;
      await climbTo(Math.max(0, floor - size - bulb.y - size * 0.32));
      actor.style.setProperty("--bulb", bulb.color);
      pose("fix");
      await wait(850);
      queue.delete(index);
      setBroken(new Set(queue));
      if (!calm) sparkle(host, bulb.x, bulb.y + 14, bulb.color);
      pose("climb");
      await wait(180);
      await climbTo(0);
      delete actor.dataset.ladder;
      await wait(140);
    };

    const nearest = () => {
      const at = (i: number) => scene.current.bulbs[i]?.x ?? Infinity;
      return [...queue].sort((a, b) => Math.abs(at(a) - x) - Math.abs(at(b) - x))[0];
    };

    const shift = async () => {
      busy = true;
      while (queue.size) {
        await wait(NOTICE_MS);
        const [first] = queue;
        const fromLeft = (scene.current.bulbs[first]?.x ?? 0) < scene.current.width / 2;
        x = fromLeft ? -OFFSTAGE : scene.current.width + OFFSTAGE;
        actor.style.transform = `translateX(${x}px)`;
        actor.dataset.on = "";
        onStage = true;
        speak("Ой-ой, бегу чинить!");
        while (queue.size) {
          await mend(nearest());
          setSay(null);
        }
        onStage = false;
        pose("cheer");
        speak("Готово! С Новым годом!");
        await wait(1900);
        setSay(null);
        await runTo(x < scene.current.width / 2 ? -OFFSTAGE : scene.current.width + OFFSTAGE);
        delete actor.dataset.on;
      }
      busy = false;
    };

    worker.current = {
      call(index) {
        if (queue.has(index)) return;
        queue.add(index);
        setBroken(new Set(queue));
        if (onStage) speak("Ну вот, опять!");
        if (busy) return;
        shift().catch((error: unknown) => {
          // Stopped halfway because the garland left the page.
          if (alive) throw error;
        });
      },
    };
    return () => {
      alive = false;
      worker.current = null;
      for (const animation of running) animation.cancel();
    };
  }, [stage, cook]);

  const breakBulb = useCallback((index: number) => worker.current?.call(index), []);
  return { broken, say, breakBulb };
}
