/**
 * Hidden switch between the live backend and the sandbox (for our own testing), as in the
 * dashboard: ten quick taps on "Q1 · Engineered by MindTech" in the footer.
 * The choice lives in this browser only; guests never see it unless they find the switch.
 */
export type ApiEnv = "production" | "sandbox";

export const API_ENVS: Record<ApiEnv, { origin: string; host: string; label: string }> = {
  production: { origin: "https://api.mindtech.kz", host: "api.mindtech.kz", label: "WORKSPACE" },
  sandbox: { origin: "https://test.mindtech.kz", host: "test.mindtech.kz", label: "SANDBOX" },
};

const STORAGE_KEY = "q1:api-env";

/** Any unknown or unreadable value means the live backend. */
export function readApiEnv(): ApiEnv {
  if (typeof window === "undefined") return "production";
  try {
    return localStorage.getItem(STORAGE_KEY) === "sandbox" ? "sandbox" : "production";
  } catch {
    return "production";
  }
}

/**
 * Stores the choice and reloads: the API origin is read once at startup, and carts, orders
 * and bookings are kept per origin, so nothing from one server leaks into the other.
 */
export function switchApiEnv(next: ApiEnv) {
  try {
    if (next === "sandbox") localStorage.setItem(STORAGE_KEY, "sandbox");
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    return; // Without storage the choice would not survive the reload.
  }
  window.location.reload();
}
