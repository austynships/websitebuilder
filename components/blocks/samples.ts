// Sample content that templates fill in for illustration. It must be replaced
// before publishing, so a real business never shows made-up homes, prices,
// people or numbers. Checked in lib/editor/publish-schema.ts.

/** Listing addresses used by templates. */
export const SAMPLE_LISTING_ADDRESSES = new Set([
  "14 Willow Lane, Northside",
  "8 Harbour View Drive, Riverside",
  "27 Maple Crescent, Oak Park",
  "3 Linden Court, West End",
  "112 Ridgeway Road, Lakeview",
  "41 Summit Avenue, Downtown",
]);

/** Agent names used by templates. */
export const SAMPLE_AGENT_NAMES = new Set(["Taylor Brooks"]);

/** Stats used by templates, as "value|label". */
export const SAMPLE_STATS = new Set(["250+|Homes sold", "$180M|In sales", "18 days|Average time to sell", "4.9★|Client rating"]);
