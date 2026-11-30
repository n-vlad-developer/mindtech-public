import { appConfig } from "../config/app.config";
import { ApiError, post, publicPath } from "./api";
import { newOwnerKey } from "../utils/order";
export const ownerStorage = (slug: string, kind: "pickup" | "reservations") =>
  `mindtech.${kind}.v1:${appConfig.apiBaseUrl}:${slug}`;
export function readOwner(slug: string, kind: "pickup" | "reservations"): string | null {
  try {
    const key = localStorage.getItem(ownerStorage(slug, kind));
    return key && /^[0-9a-f]{64}$/.test(key) ? key : null;
  } catch {
    return null;
  }
}
export function ensureOwner(slug: string, kind: "pickup" | "reservations", fresh = false): string {
  const key = (!fresh && readOwner(slug, kind)) || newOwnerKey();
  const storage = ownerStorage(slug, kind);
  try {
    localStorage.setItem(storage, key);
    if (localStorage.getItem(storage) !== key) throw Error();
  } catch {
    throw new Error("storage");
  }
  return key;
}
/** Retrying a create always uses the same key and body, with a current lookup first. */
export async function createOperation<T>(
  slug: string,
  kind: "pickup" | "reservations",
  key: string,
  body: object,
): Promise<T> {
  const current = () => post<T>(publicPath(slug, `${kind}/current/`), { owner_key: key });
  try {
    return await current();
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  const send = () => post<T>(publicPath(slug, `${kind}/`), { ...body, owner_key: key });
  try {
    return await send();
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) throw e;
    try {
      return await current();
    } catch (recovery) {
      if (recovery instanceof ApiError && recovery.status === 404) return send();
      throw recovery;
    }
  }
}
