import "server-only";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_BUCKET, templateImageFile } from "@/lib/images/url";

export { replaceTemplateImages, templateImagesIn } from "./images";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Templates point at photos bundled in public/template-assets. A new site
// gets its own copy of each, so the owner can keep, replace or delete them
// like their own uploads, and publishing only ever sees the site's images.

const ASSET_DIR = path.join(process.cwd(), "public", "template-assets");

/** Uploads one copy of each template photo into the site's folder. Failures map to nothing. */
export async function copyTemplateImages(siteId: string, refs: Iterable<string>): Promise<Map<string, string>> {
  const bucket = supabaseAdmin().storage.from(IMAGE_BUCKET);
  const map = new Map<string, string>();
  await Promise.all(
    [...refs].map(async (ref) => {
      const file = templateImageFile(ref);
      if (!file) return;
      try {
        const bytes = await readFile(path.join(ASSET_DIR, file));
        const dest = `${siteId}/${randomUUID()}.webp`;
        const { error } = await bucket.upload(dest, bytes, { contentType: "image/webp", upsert: false });
        if (error) throw new Error(error.message);
        map.set(ref, dest);
      } catch (err) {
        console.error(`Template photo ${file} wasn't copied:`, err instanceof Error ? err.message : err);
      }
    }),
  );
  return map;
}
