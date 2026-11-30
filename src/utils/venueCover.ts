import type { Venue } from "../types/public-api";
import { mediaUrl } from "../services/api";
/** An explicitly empty cover must never resurrect the old QR background. */
export function venueCover(venue: Pick<Venue, "cover_url" | "background">): string {
  return mediaUrl(venue.cover_url === undefined ? venue.background : venue.cover_url);
}
