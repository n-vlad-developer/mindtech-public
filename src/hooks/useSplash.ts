import { useEffect, useState } from "react";
import { appConfig } from "../config/app.config";

function shouldShowSplash(): boolean {
  try {
    return sessionStorage.getItem(appConfig.splashSessionKey) !== "1";
  } catch {
    return true;
  }
}

function markSplashShown() {
  try {
    sessionStorage.setItem(appConfig.splashSessionKey, "1");
  } catch {
    /* storage unavailable (private mode) — splash just shows again next time */
  }
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Controls the Q1 splash: shown once per session, starts after fonts are ready
 * (as in the original Q1 loader), and leaves as soon as data is ready AND the
 * logo has been assembled. Never adds waiting on top of that.
 *
 * Returns `ready` — true once the interface underneath may play its entrance.
 */
export function useSplash(pending: boolean) {
  const [visible, setVisible] = useState(shouldShowSplash);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(!visible);
  const leaving = visible && elapsed && !pending;

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let frame = 0;
    let timer = 0;
    const reduce = prefersReducedMotion();
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (cancelled) return;
        setPlaying(true);
        timer = window.setTimeout(
          () => setElapsed(true),
          reduce ? 100 : appConfig.splashMinDurationMs,
        );
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
    // Runs once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!leaving) return;
    markSplashShown();
    const timer = window.setTimeout(
      () => setVisible(false),
      prefersReducedMotion() ? 0 : appConfig.splashLeaveMs,
    );
    return () => clearTimeout(timer);
  }, [leaving]);

  return { visible, playing, leaving, ready: !visible || leaving };
}
