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

/** Names of the sample people in template profiles. */
export const SAMPLE_AGENT_NAMES = new Set(["Taylor Brooks", "Jamie Rivera"]);

/** Stats used by templates, as "value|label". */
export const SAMPLE_STATS = new Set([
  // Real Estate Agent
  "250+|Homes sold",
  "$180M|In sales",
  "18 days|Average time to sell",
  "4.9★|Client rating",
  // Hair & Beauty Salon
  "12 years|Behind the chair",
  "9,000+|Happy clients",
  "5★|Google rating",
  "100%|Cruelty-free products",
]);
