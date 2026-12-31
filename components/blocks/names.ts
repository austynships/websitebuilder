/** The block types a page may contain (PRD 8.3). */
export const BLOCK_NAMES = ["Header", "Hero", "Services", "Gallery", "Testimonials", "ContactForm", "ServiceArea", "Listings", "Stats", "AgentProfile", "Footer"] as const;
export type BlockName = (typeof BLOCK_NAMES)[number];
