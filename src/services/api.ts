import { appConfig } from "../config/app.config";

/** Paths include /api/...; keep all restaurant requests on the configured origin. */
export function apiUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("API path must start with a single slash");
  }
  const url = new URL(path, appConfig.apiBaseUrl);
  if (url.origin !== appConfig.apiBaseUrl) {
    throw new Error("API path must use the configured origin");
  }
  return url.href;
}

export function apiFetch(path: string, options?: RequestInit): Promise<Response> {
  const url = apiUrl(path);
  return fetch(import.meta.env.DEV ? new URL(url).pathname + new URL(url).search : url, {
    credentials: "omit",
    cache: "no-store",
    ...options,
  });
}

/** Public order updates use the same backend as HTTP requests. */
export function guestStatusWebSocketUrl(): string {
  const url = new URL("/ws/guest/status/", appConfig.apiBaseUrl);
  if (import.meta.env.DEV) {
    url.host = window.location.host;
    url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  } else url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.href;
}

export class ApiError extends Error {
  status: number;
  body: unknown;
  retryAfter: number;
  constructor(status: number, body: unknown, retryAfter = 0) {
    super("API request failed");
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}
let blockedUntil = 0;
export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  if (Date.now() < blockedUntil)
    throw new ApiError(429, null, Math.ceil((blockedUntil - Date.now()) / 1000));
  const signal = options?.signal
    ? AbortSignal.any([options.signal, AbortSignal.timeout(20000)])
    : AbortSignal.timeout(20000);
  const response = await apiFetch(path, { ...options, signal });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const header = response.headers.get("Retry-After");
    const parsedSeconds = header
      ? Number.isFinite(Number(header))
        ? Number(header)
        : Math.max(0, (Date.parse(header) - Date.now()) / 1000)
      : 60;
    const seconds = Number.isFinite(parsedSeconds) ? Math.max(1, parsedSeconds) : 60;
    if (response.status === 429) blockedUntil = Date.now() + seconds * 1000;
    throw new ApiError(response.status, body, seconds);
  }
  return body as T;
}
export const post = <T>(path: string, body: unknown) =>
  request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const publicPath = (slug: string, suffix = "") =>
  `/api/guest/public/${encodeURIComponent(slug)}/${suffix}`;
export function mediaUrl(path: string | undefined | null): string {
  if (!path) return "";
  try {
    const u = new URL(path, appConfig.apiBaseUrl);
    if (u.protocol === "https:") return u.href;
    // Plain http would be blocked as mixed content on the https site; allow it only for local mocks.
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    return import.meta.env.DEV && u.protocol === "http:" && local ? u.href : "";
  } catch {
    return "";
  }
}
