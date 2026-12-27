// Cancellation rules, shared by checkout, "My stay" and the tests. Deadlines count back from 2:00 PM Addis (11:00 UTC) on arrival day.
export type Kind = "flex" | "holiday" | "nonref";
export type Policy = { plan: "flex" | "nonref"; holiday: boolean; firstNight: number; bookedAt: string };
const DAY = 86_400_000;
export const before = (checkIn: string, days: number) => Date.parse(`${checkIn}T11:00:00Z`) - days * DAY;
export const kindOf = (p: { plan: "flex" | "nonref"; holiday: boolean }): Kind => (p.plan === "nonref" ? "nonref" : p.holiday ? "holiday" : "flex");

export function refundFor(p: Policy, total: number, checkIn: string, now = Date.now()) {
  const kind = kindOf(p);
  if (kind === "nonref") return 0;
  if (kind === "flex") return now <= before(checkIn, 2) ? total : Math.max(0, total - p.firstNight);
  const booked = Date.parse(p.bookedAt);
  // 24 free hours, only for bookings made at least 7 days ahead.
  if ((booked <= before(checkIn, 7) && now <= booked + DAY) || now <= before(checkIn, 14)) return total;
  return now <= before(checkIn, 7) ? Math.round(total / 2) : 0;
}
