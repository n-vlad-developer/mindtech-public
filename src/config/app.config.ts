/** Public frontend settings. */
export const appConfig = {
  /** Vite dev server uses the test backend; production builds use the live backend. */
  apiBaseUrl: import.meta.env.DEV
    ? import.meta.env.VITE_API_ORIGIN || "https://test.mindtech.kz"
    : "https://api.mindtech.kz",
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
