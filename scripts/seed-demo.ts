import "../src/lib/load-env";
import { db } from "../src/db";
import { offers, roomTypes, seasonRates, seasons } from "../src/db/schema";
import { ROOM_DEFS, type Vals } from "./rooms";

// DEMO DATA: made-up numbers so the whole site works end to end. Replace with real data in the dashboard (Rates & rooms) when you have it.
const DEMO: Record<string, Vals> = {
  classic: { units: 14, baseRate: 6500, breakfastRate: 700 },
  deluxe: { units: 12, baseRate: 8500, breakfastRate: 700 },
  premier: { units: 8, baseRate: 10500, breakfastRate: 700 },
  "junior-suite": { units: 6, baseRate: 13500, breakfastRate: 700 },
  "executive-suite": { units: 4, baseRate: 17500, breakfastRate: 700 },
  "diplomatic-suite": { units: 2, baseRate: 24000, breakfastRate: 700 },
  "presidential-suite": { units: 1, baseRate: 35000, breakfastRate: 700 },
};
const SEASONS = [
  { name: "Holiday season", kind: "high" as const, startsOn: "2026-12-24", endsOn: "2027-01-05", priority: 10, uplift: 1.2 },
  { name: "Genna", kind: "high" as const, startsOn: "2027-01-06", endsOn: "2027-01-08", priority: 10, uplift: 1.4 },
  { name: "Timket", kind: "high" as const, startsOn: "2027-01-17", endsOn: "2027-01-20", priority: 10, uplift: 1.4 },
];

if (Object.values(DEMO).reduce((t, v) => t + v.units, 0) !== 47) throw new Error("Demo units must add up to 47");
await db.insert(roomTypes).values(ROOM_DEFS.map((d) => ({ ...d, ...DEMO[d.slug] }))).onConflictDoNothing();
if ((await db.select().from(seasons)).length === 0) {
  const rooms = await db.select().from(roomTypes);
  for (const { uplift, ...s } of SEASONS) {
    const [{ id }] = await db.insert(seasons).values(s).returning({ id: seasons.id });
    await db.insert(seasonRates).values(rooms.map((r) => ({ seasonId: id, roomTypeId: r.id, nightlyRate: Math.round((r.baseRate * uplift) / 100) * 100 })));
  }
}
if ((await db.select().from(offers)).length === 0) {
  await db.insert(offers).values([
    { kind: "long_stay", title: "Stay longer", percent: 10, minNights: 4, sort: 0 },
    { kind: "early_booking", title: "Early booking", percent: 8, daysAhead: 30, sort: 1 },
    { kind: "weekend_breakfast", title: "Weekend breakfast", freeGuests: 2, sort: 2 },
  ]);
}
console.log("demo data ready");
process.exit(0);
