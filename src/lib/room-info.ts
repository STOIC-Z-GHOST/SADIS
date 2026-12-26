// SAMPLE sizes, guest limits and features: replace with the hotel's real figures.
const BASE = ["Free Wi-Fi", "Smart TV", "Safe", "Walk-in shower"];
const INFO: Record<string, { size: number; maxAdults: number; maxChildren: number; max: number; features: string[] }> = {
  classic: { size: 24, maxAdults: 2, maxChildren: 1, max: 3, features: BASE },
  deluxe: { size: 30, maxAdults: 2, maxChildren: 1, max: 3, features: [...BASE, "Armchair seating"] },
  premier: { size: 34, maxAdults: 2, maxChildren: 2, max: 4, features: [...BASE, "Higher floor", "City view"] },
  "junior-suite": { size: 42, maxAdults: 2, maxChildren: 2, max: 4, features: [...BASE, "Sitting area", "Bathtub"] },
  "executive-suite": { size: 55, maxAdults: 3, maxChildren: 2, max: 4, features: [...BASE, "Living room", "Work desk", "Kitchenette"] },
  "diplomatic-suite": { size: 75, maxAdults: 4, maxChildren: 2, max: 6, features: [...BASE, "Living and dining area", "Meeting table", "Bathtub"] },
  "presidential-suite": { size: 120, maxAdults: 6, maxChildren: 3, max: 8, features: [...BASE, "Top floor", "Lounge", "Bathtub"] },
};
// Rooms added from the dashboard get a cautious default until they are listed above.
export const roomInfo = (slug: string) => INFO[slug] ?? { size: 0, maxAdults: 2, maxChildren: 1, max: 2, features: BASE };

export const fits = (slug: string, adults: number, children: number) => {
  const r = roomInfo(slug);
  return adults <= r.maxAdults && children <= r.maxChildren && adults + children <= r.max;
};
export const limitText = (slug: string) => {
  const r = roomInfo(slug);
  return `Up to ${r.maxAdults} adults and ${r.maxChildren} ${r.maxChildren === 1 ? "child" : "children"}, ${r.max} guests in total`;
};

// Shares a group between two rooms, each with at least one adult, as evenly as the limits allow. Null if it cannot be done.
export function split(a: string, b: string, adults: number, ages: number[]) {
  let best: { adults: number; ages: number[] }[] | null = null, score = Infinity;
  for (let n = 1; n < adults; n++)
    for (let mask = 0; mask < 1 << ages.length; mask++) {
      const first = ages.filter((_, i) => mask & (1 << i)), second = ages.filter((_, i) => !(mask & (1 << i)));
      if (!fits(a, n, first.length) || !fits(b, adults - n, second.length)) continue;
      const diff = Math.abs(n + first.length - (adults - n + second.length));
      if (diff < score) { score = diff; best = [{ adults: n, ages: first }, { adults: adults - n, ages: second }]; }
    }
  return best;
}

export const whyNot = (slug: string, adults: number, children: number) => {
  const r = roomInfo(slug);
  return adults > r.maxAdults ? `MAX ${r.maxAdults} ADULTS` : children > r.maxChildren ? `MAX ${r.maxChildren} ${r.maxChildren === 1 ? "CHILD" : "CHILDREN"}` : `MAX ${r.max} GUESTS`;
};
