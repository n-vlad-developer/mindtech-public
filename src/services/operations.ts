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
/**
 * Creates an order or a reservation once per owner key: a current/ lookup first (a retry
 * after a failure finds what was already created), then the create. 201 is new, 200 the same
 * key's existing one. Failures are never re-sent automatically.
 */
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
  try {
    return await post<T>(publicPath(slug, `${kind}/`), { ...body, owner_key: key });
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) throw e;
    // A 5xx or a lost connection: the operation may exist. Look it up; never re-send by
    // itself. Trying again is the guest's click, with the same key and body.
    try {
      return await current();
    } catch {
      throw e;
    }
  }
}
