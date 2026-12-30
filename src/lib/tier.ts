// Which perks a room gets. Set per room in the dashboard; rooms saved before that setting existed go by their original slug.
export type Tier = "standard" | "suite" | "top";
export const TIERS: Record<Tier, string> = { standard: "Standard room", suite: "Suite: meals and airport included", top: "Top suite: also car and driver" };
const FIRST: Record<string, Tier> = { "executive-suite": "suite", "diplomatic-suite": "top", "presidential-suite": "top" };
export const tierOf = (r: { slug: string; tier?: string | null }): Tier => (r.tier && r.tier in TIERS ? (r.tier as Tier) : (FIRST[r.slug] ?? "standard"));
