import { PRODUCT_PHOTOS } from "./product-photo-map";
import { safeImageUrl } from "./product-look";

/**
 * The picture address for a product. A photo address the desk typed in (an https link) always wins.
 * Otherwise the app's own photo for that product code is used (see `npm run photos`), and a stored
 * path to one of our files only counts when the map has no photo for the code, so a re-shot photo
 * replaces the old one everywhere the moment the new code is deployed.
 */
export function resolveProductImage(code: string, stored: string | null | undefined): string | null {
  const safe = safeImageUrl(stored);
  if (safe?.startsWith("https://")) return safe;
  return PRODUCT_PHOTOS[code] ?? safe;
}
