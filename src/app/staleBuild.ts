/**
 * After a new release the files of the previous build are gone, so a tab opened before it
 * fails to load a lazy part of the app (cart, booking, venue page). One reload fetches the new
 * build; the flag stops a reload loop if the files are missing for another reason.
 */
const KEY = "q1-pickup:reloaded-for-update";

export const isStaleBuildError = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|module script failed|Unable to preload|Failed to fetch dynamically/i.test(
    error.message,
  );

/** Reloads the page once per session; false when it already did (show an error instead). */
export function reloadForNewBuild(): boolean {
  try {
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, "1");
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/** Call once at startup: Vite reports failed lazy imports with `vite:preloadError`. */
export function watchForNewBuild() {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadForNewBuild()) event.preventDefault();
  });
  // A page that has worked for a while may reload again after the next release.
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* storage unavailable */
    }
  }, 15000);
}
