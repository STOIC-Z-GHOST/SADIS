// Pure pricing: no DB, easy to test. Dates are "YYYY-MM-DD" (hotel-local), nights = check-in..check-out-1.
import type { Offer } from "./offers";

export type Kind = "low" | "high" | "peak";
export type SeasonRate = { startsOn: string; endsOn: string; priority: number; rate: number; kind?: "high" | "peak" };
const DAY = 86_400_000;

export const nightsBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function seasonFor(date: string, seasons: SeasonRate[], baseRate: number): { rate: number; kind: Kind } {
  const hit = seasons.filter((s) => s.startsOn <= date && date <= s.endsOn).sort((a, b) => b.rate - a.rate)[0]; // overlapping seasons: the higher rate wins
  return hit ? { rate: hit.rate, kind: hit.kind ?? "high" } : { rate: baseRate, kind: "low" };
}

// Offer rules: percent offers do not stack (the biggest applies, on the room charge). A "weekend" stay has a Friday or Saturday night.
// Weekend breakfast makes breakfast free for up to N guests when the guest adds breakfast.
export function quote(
  checkIn: string, checkOut: string, baseRate: number, seasons: SeasonRate[], taxRate = 0,
  extras?: { guests: number; breakfastRate: number }, ctx?: { today: string; offers: Offer[]; elite?: boolean; nonref?: boolean },
) {
  const nights = nightsBetween(checkIn, checkOut);
  if (!(nights > 0)) throw new Error("Check-out must be after check-in");
  const lines = Array.from({ length: nights }, (_, i) => {
    const date = new Date(Date.parse(checkIn) + i * DAY).toISOString().slice(0, 10);
    return { date, ...seasonFor(date, seasons, baseRate) };
  });
  const rooms = lines.reduce((t, l) => t + l.rate, 0);
  const offers = ctx?.offers ?? [];

  const pct = offers
    .filter((o) => o.percent > 0 && ((o.kind === "long_stay" && nights >= o.minNights) || (o.kind === "early_booking" && ctx && nightsBetween(ctx.today, checkIn) >= o.daysAhead)))
    .sort((a, b) => b.percent - a.percent)[0];
  const percentOff = pct ? Math.round((rooms * pct.percent) / 100) : 0;
  // Returning guests: the cheapest night in every five is free. It never adds to a percent offer; the bigger saving wins.
  const freeNights = ctx?.elite ? lines.map((l) => l.rate).sort((a, b) => a - b).slice(0, Math.floor(nights / 5)).reduce((t, n) => t + n, 0) : 0;
  const free = freeNights > percentOff;
  const other = free ? freeNights : percentOff;
  // The non-refundable 10% never stacks, and is only used when it saves more than anything else.
  const nonrefOff = Math.round(rooms * 0.1), nonrefSaving = Math.max(0, nonrefOff - other);
  const nonref = !!ctx?.nonref && nonrefSaving > 0;
  const discount = nonref ? nonrefOff : other;

  const weekend = lines.some((l) => [5, 6].includes(new Date(l.date + "T00:00:00Z").getUTCDay()));
  const bfOffer = weekend ? offers.filter((o) => o.kind === "weekend_breakfast" && o.freeGuests > 0).sort((a, b) => b.freeGuests - a.freeGuests)[0] : undefined;
  const freeBfGuests = bfOffer?.freeGuests ?? 0;
  const paidGuests = extras ? Math.max(0, extras.guests - freeBfGuests) : 0;
  const breakfast = extras ? paidGuests * nights * extras.breakfastRate : 0;
  const bfSaving = extras && bfOffer && extras.breakfastRate > 0 ? (extras.guests - paidGuests) * nights * extras.breakfastRate : 0;

  const applied = [nonref ? { id: 0, kind: "elite", title: "Non-refundable rate", percent: 10 } as unknown as Offer : free ? { id: 0, kind: "elite", title: "Fifth night free", percent: 0 } as unknown as Offer : pct, bfSaving > 0 ? bfOffer : undefined].filter((o): o is Offer => !!o).map((o) => ({ id: o.id, kind: o.kind, title: o.title, percent: o.percent }));
  const subtotal = rooms - discount + breakfast;
  const tax = Math.round(subtotal * taxRate);
  return { nights, lines, rooms, discount, breakfast, subtotal, tax, taxRate, total: subtotal + tax, applied, freeBfGuests, nonref, nonrefSaving, holiday: lines.some((l) => l.kind !== "low") };
}
