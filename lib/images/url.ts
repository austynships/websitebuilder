import { publicEnv } from "@/lib/env/public";

// The one place image URLs are built (PRD 8.8), so storage can move later.
// Page data stores only the storage path: "{siteId}/{uuid}.webp".

export const IMAGE_BUCKET = "site-images";
const PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpe?g|png)$/i;

// Template photos ship with the app in public/template-assets and are written
// in templates as "template:{template}/{file}.webp". Creating a site copies
// them into its own storage folder, so they never reach a published page.
const TEMPLATE_PATH = /^template:([a-z0-9-]+\/[a-z0-9-]+\.webp)$/;

export function isImagePath(value: unknown): value is string {
  return typeof value === "string" && PATH.test(value);
}

/** "template:real-estate/hero.webp" → "real-estate/hero.webp", else null. */
export function templateImageFile(value: unknown): string | null {
  return typeof value === "string" ? (TEMPLATE_PATH.exec(value)?.[1] ?? null) : null;
}

export function getImageUrl(path: unknown): string | null {
  const templateFile = templateImageFile(path);
  if (templateFile) return `/template-assets/${templateFile}`;
  if (!isImagePath(path)) return null;
  return `${publicEnv().NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}
