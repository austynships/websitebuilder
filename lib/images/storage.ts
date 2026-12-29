import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { IMAGE_BUCKET } from "./url";

/** Deletes every image in a site's folder. Throws if storage can't be reached. */
export async function deleteSiteImages(siteId: string): Promise<void> {
  const bucket = supabaseAdmin().storage.from(IMAGE_BUCKET);
  for (;;) {
    const { data, error } = await bucket.list(siteId, { limit: 1000 });
    if (error) throw new Error(`Listing images failed: ${error.message}`);
    if (!data?.length) return;
    const { error: removeError } = await bucket.remove(data.map((f) => `${siteId}/${f.name}`));
    if (removeError) throw new Error(`Deleting images failed: ${removeError.message}`);
    if (data.length < 1000) return;
  }
}
