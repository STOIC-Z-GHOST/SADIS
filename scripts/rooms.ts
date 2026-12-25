// Room type definitions shared by the seed scripts. Names and blurbs show on the site; edit freely.
export const ROOM_DEFS = [
  { slug: "classic", name: "Classic Room", blurb: "Our essential room, ideal for short stays.", bedChoice: true },
  { slug: "deluxe", name: "Deluxe Room", blurb: "More space and a better view.", bedChoice: true },
  { slug: "premier", name: "Premier / Club Room", blurb: "Higher floor and better views.", bedChoice: true },
  { slug: "junior-suite", name: "Junior Suite", blurb: "Extra space with a sitting area.", bedChoice: false },
  { slug: "executive-suite", name: "Executive Suite", blurb: "One bedroom with a separate living room.", bedChoice: false },
  { slug: "diplomatic-suite", name: "Diplomatic Suite", blurb: "Living, dining and meeting space.", bedChoice: false },
  { slug: "presidential-suite", name: "Presidential Suite", blurb: "Our flagship suite, top-floor exclusivity.", bedChoice: false },
].map((r, i) => ({ ...r, sort: i }));
export type Vals = { units: number; baseRate: number; breakfastRate: number };
