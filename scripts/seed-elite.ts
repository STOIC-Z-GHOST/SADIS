import "../src/lib/load-env";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { bookings, roomTypes } from "../src/db/schema";

// Demo only: gives an email three finished, paid stays. Usage: npm run db:seed:elite -- you@example.com
const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes("@")) throw new Error("Usage: npm run db:seed:elite -- you@example.com");
const [room] = await db.select().from(roomTypes).where(eq(roomTypes.slug, "classic"));
if (!room) throw new Error("Seed the rooms first");
const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);
const stamp = Date.now().toString(36).toUpperCase().slice(-4);
await db.insert(bookings).values([90, 60, 30].map((ago, i) => ({
  ref: `SD-D${stamp}${i}`, txRef: `demo-${stamp}-${i}`, roomTypeId: room.id, checkIn: day(ago), checkOut: day(ago - 2), guests: 1,
  firstName: "Demo", lastName: "Returning guest", email, total: 0, status: "paid" as const, holdExpiresAt: new Date(),
})));
console.log(`${email} now has three past stays`);
process.exit(0);
