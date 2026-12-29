import { publicEnv } from "@/lib/env/public";

// The one place image URLs are built (PRD 8.8), so storage can move later.
// Page data stores only the storage path: "{siteId}/{uuid}.webp".

export const IMAGE_BUCKET = "site-images";
const PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpe?g|png)$/i;

export function isImagePath(value: unknown): value is string {
  return typeof value === "string" && PATH.test(value);
}

export function getImageUrl(path: unknown): string | null {
  if (!isImagePath(path)) return null;
  return `${publicEnv().NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}
