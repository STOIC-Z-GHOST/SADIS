// Weekend brunch and late Sunday checkout. Change the rules here; the wording is in policy.ts.
const day = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

export function weekendPerks(checkIn: string, checkOut: string, o: { suite: boolean; elite: boolean }) {
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 864e5);
  const mornings = Array.from({ length: nights }, (_, i) => day(new Date(Date.parse(checkIn) + (i + 1) * 864e5).toISOString().slice(0, 10)));
  return [
    ...(mornings.some((d) => d === 0 || d === 6) ? ["Weekend brunch until 2:00 PM"] : []),
    ...(day(checkOut) === 0 && (o.suite || o.elite || nights >= 3) ? ["3:00 PM checkout on Sunday"] : []),
  ];
}
