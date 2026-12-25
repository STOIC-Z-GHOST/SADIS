import "../src/lib/load-env";
import { db } from "../src/db";
import { roomTypes } from "../src/db/schema";
import { ROOM_DEFS, type Vals } from "./rooms";

// REAL data. Fill in for every room type: units (all seven add up to 47), low-season nightly rate (ETB) and breakfast price (ETB per guest per night).
// Want sample numbers to try the site first? Use `npm run db:seed:demo` instead. You can always change everything later in the dashboard (Rates & rooms).
const REAL: Record<string, Vals> = {
  classic: { units: 0, baseRate: 0, breakfastRate: 0 },
  deluxe: { units: 0, baseRate: 0, breakfastRate: 0 },
  premier: { units: 0, baseRate: 0, breakfastRate: 0 },
  "junior-suite": { units: 0, baseRate: 0, breakfastRate: 0 },
  "executive-suite": { units: 0, baseRate: 0, breakfastRate: 0 },
  "diplomatic-suite": { units: 0, baseRate: 0, breakfastRate: 0 },
  "presidential-suite": { units: 0, baseRate: 0, breakfastRate: 0 },
};
const rows = ROOM_DEFS.map((d) => ({ ...d, ...REAL[d.slug] }));
if (rows.reduce((t, r) => t + r.units, 0) !== 47) throw new Error("Room units must add up to 47 (edit scripts/seed.ts).");
if (rows.some((r) => !r.baseRate)) throw new Error("Set the low-season baseRate for every room in scripts/seed.ts.");
await db.insert(roomTypes).values(rows).onConflictDoNothing();
console.log("seeded");
process.exit(0);
