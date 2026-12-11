import { API_ENVS, readApiEnv } from "./apiEnv";

/** Public frontend settings. */
export const appConfig = {
  /**
   * Restaurant backend origin from VITE_API_ORIGIN (.env.development, .env.production,
   * .env.staging). Without it: dev uses the test backend, builds use the live backend.
   * The hidden sandbox switch in the footer (see apiEnv.ts) overrides it with the test backend.
   */
  apiBaseUrl:
    readApiEnv() === "sandbox"
      ? API_ENVS.sandbox.origin
      : import.meta.env.VITE_API_ORIGIN ||
        (import.meta.env.DEV ? API_ENVS.sandbox.origin : API_ENVS.production.origin),
  /** Splash is shown once per browser session (back navigation from Q1 skips it). */
  splashSessionKey: "q1-pickup:splash-shown",
  /**
   * Time the original Q1 splash needs to assemble the logo and tagline.
   * The original guest loader waits 1.8–1.9 s; here it is shortened so the
   * catalog is never held back longer than the brand moment itself.
   */
  splashMinDurationMs: 1200,
  splashLeaveMs: 320,
} as const;

export const mindtechLinks = {
  site: "https://mindtech.kz/",
  documents: "https://mindtech.kz/ru/documents/",
  email: "info@mindtech.kz",
  instagram: "https://www.instagram.com/mindtechkz/",
} as const;
