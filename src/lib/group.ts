// Room combinations for a group: up to MAX_ROOMS rooms in one booking.
import { splitRooms, type Info } from "./room-info";

export const MAX_ROOMS = 3;
export type GroupRoom = { slug: string; name: string; info: Info; free: number; perNight: number; total: number };

function combos(rooms: GroupRoom[], size: number, from = 0, picked: GroupRoom[] = []): GroupRoom[][] {
  if (picked.length === size) return [picked];
  return rooms.slice(from).flatMap((r, i) => (picked.filter((p) => p === r).length < r.free ? combos(rooms, size, from + i, [...picked, r]) : []));
}

const fitting = (all: GroupRoom[][], adults: number, ages: number[]) => all.filter((c) => splitRooms(c.map((r) => r.info), adults, ages));

export function groupOptions(rooms: GroupRoom[], adults: number, ages: number[]) {
  const sizes = Array.from({ length: MAX_ROOMS }, (_, i) => combos(rooms, i + 1));
  const price = (c: GroupRoom[]) => c.reduce((t, r) => t + r.total, 0);
  const bySize = sizes.map((all) => fitting(all, adults, ages).sort((a, z) => price(a) - price(z)));
  // Cheapest of each room count, then the next cheapest, up to four.
  const first = bySize.flatMap((l) => l.slice(0, 1));
  const rest = bySize.flatMap((l) => l.slice(1, 3)).sort((a, z) => price(a) - price(z));
  const options = [...first, ...rest].slice(0, 4).sort((a, z) => price(a) - price(z)).map((c) => ({
    slugs: c.map((r) => r.slug), names: c.map((r) => r.name), perNight: c.reduce((t, r) => t + r.perNight, 0),
  }));
  if (options.length) return { options, smaller: null };

  // Nothing fits: find the largest smaller party that does, lowering adults first, then children.
  const all = sizes.flat();
  for (let drop = 1; drop < adults + ages.length; drop++)
    for (let fewerKids = 0; fewerKids <= Math.min(drop, ages.length); fewerKids++) {
      const a = adults - (drop - fewerKids), k = ages.slice(0, ages.length - fewerKids);
      if (a >= 1 && fitting(all, a, k).length) return { options, smaller: { adults: a, ages: k } };
    }
  return { options, smaller: null };
}
