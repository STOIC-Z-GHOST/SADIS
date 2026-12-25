// Pure pricing: no DB, easy to test. Dates are "YYYY-MM-DD" (hotel-local), nights = check-in..check-out-1.
export type Kind = "low" | "high" | "peak";
export type SeasonRate = { startsOn: string; endsOn: string; priority: number; rate: number; kind?: "high" | "peak" };
const DAY = 86_400_000;

export const nightsBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function seasonFor(date: string, seasons: SeasonRate[], baseRate: number): { rate: number; kind: Kind } {
  const hit = seasons.filter((s) => s.startsOn <= date && date <= s.endsOn).sort((a, b) => b.priority - a.priority)[0];
  return hit ? { rate: hit.rate, kind: hit.kind ?? "high" } : { rate: baseRate, kind: "low" };
}

export function quote(checkIn: string, checkOut: string, baseRate: number, seasons: SeasonRate[], taxRate = 0, extras?: { guests: number; breakfastRate: number }) {
  const nights = nightsBetween(checkIn, checkOut);
  if (!(nights > 0)) throw new Error("Check-out must be after check-in");
  const lines = Array.from({ length: nights }, (_, i) => {
    const date = new Date(Date.parse(checkIn) + i * DAY).toISOString().slice(0, 10);
    return { date, ...seasonFor(date, seasons, baseRate) };
  });
  const rooms = lines.reduce((t, l) => t + l.rate, 0);
  const breakfast = extras ? extras.guests * nights * extras.breakfastRate : 0;
  const subtotal = rooms + breakfast;
  const tax = Math.round(subtotal * taxRate);
  return { nights, lines, rooms, breakfast, subtotal, tax, taxRate, total: subtotal + tax };
}
