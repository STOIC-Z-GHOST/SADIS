// SAMPLE defaults, used until a room's figures are saved in the dashboard (Rates & rooms).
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
export type Info = (typeof INFO)[string];
type Row = { slug: string; size?: number | null; maxAdults?: number | null; maxChildren?: number | null; maxGuests?: number | null; features?: string[] | null };
export const infoOf = (r: Row): Info => {
  const d = INFO[r.slug] ?? { size: 0, maxAdults: 2, maxChildren: 1, max: 2, features: BASE };
  return { size: r.size ?? d.size, maxAdults: r.maxAdults ?? d.maxAdults, maxChildren: r.maxChildren ?? d.maxChildren, max: r.maxGuests ?? d.max, features: r.features ?? d.features };
};

// One baby under 2 per room sleeps in a cot and is not counted. Everyone else is.
const counted = (ages: number[]) => ages.length - (ages.some((a) => a < 2) ? 1 : 0);
export const fits = (r: Info, adults: number, ages: number[]) => {
  const children = counted(ages);
  return adults <= r.maxAdults && children <= r.maxChildren && adults + children <= r.max;
};
export const limitText = (r: Info) =>
  `Up to ${r.maxAdults} adults and ${r.maxChildren} ${r.maxChildren === 1 ? "child" : "children"}, ${r.max} guests in total, plus 1 baby under 2 in a cot`;

type Part = { adults: number; ages: number[] };
// Shares a group between rooms, each with at least one adult, as evenly as the limits allow. Null if it cannot be done.
export function splitRooms(rooms: Info[], adults: number, ages: number[]): Part[] | null {
  const babies = ages.filter((a) => a < 2), kids = ages.filter((a) => a >= 2);
  let best: number[][] | null = null, score = Infinity;
  const go = (i: number, a: number, k: number, b: number, done: number[][], sum: number) => {
    if (i === rooms.length) { if (!a && !k && !b && sum < score) { score = sum; best = done; } return; }
    const r = rooms[i], after = rooms.length - 1 - i;
    for (let x = Math.min(r.maxAdults, a - after); x >= 1; x--)
      for (let y = Math.min(k, r.maxChildren); y >= 0; y--)
        for (let z = Math.min(b, r.maxChildren + 1); z >= 0; z--) {
          const counted = y + Math.max(0, z - 1);
          if (counted <= r.maxChildren && x + counted <= r.max) go(i + 1, a - x, k - y, b - z, [...done, [x, y, z]], sum + (x + y + z) ** 2);
        }
  };
  go(0, adults, kids.length, babies.length, [], 0);
  if (!best) return null;
  let k = 0, b = 0;
  return (best as number[][]).map(([x, y, z]) => ({ adults: x, ages: [...kids.slice(k, (k += y)), ...babies.slice(b, (b += z))] }));
}
export const split = (a: Info, b: Info, adults: number, ages: number[]) => splitRooms([a, b], adults, ages);

export const whyNot = (r: Info, adults: number, ages: number[]) =>
  adults > r.maxAdults ? `MAX ${r.maxAdults} ADULTS` : counted(ages) > r.maxChildren ? `MAX ${r.maxChildren} ${r.maxChildren === 1 ? "CHILD" : "CHILDREN"}` : `MAX ${r.max} GUESTS`;
