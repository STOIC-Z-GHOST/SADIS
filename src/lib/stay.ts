// Rules for "My stay": who is signed in, what they may ask for, and cancelling.
import { and, eq, inArray, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { bookings, guestRequests, relocations, roomTypes, waitlist } from "@/db/schema";
import { before, kindOf, refundFor, type Policy } from "./rates";
import { perksOf } from "./booking-perks";
import { todayInAddis } from "./data";
import { emailFromToken } from "./elite";

export const COOKIE = "stay"; // signed "stay:REF", one hour

export async function currentStay() {
  const value = emailFromToken((await cookies()).get(COOKIE)?.value);
  if (!value?.startsWith("stay:")) return null;
  let [first] = await db.select().from(bookings).where(eq(bookings.ref, value.slice(5)));
  if (!first) return null;
  // A code whose booking was replaced (waitlist upgrade or room move) opens the new booking.
  for (let i = 0; i < 3 && first.status !== "paid"; i++) {
    const [up] = await db.select({ ref: waitlist.offeredRef }).from(waitlist).where(and(eq(waitlist.backupRef, first.ref), eq(waitlist.status, "done")));
    const [moved] = await db.select({ ref: relocations.newRef }).from(relocations).where(and(eq(relocations.ref, first.ref), eq(relocations.status, "moved")));
    const next = up?.ref ?? moved?.ref;
    if (!next) break;
    const [row] = await db.select().from(bookings).where(eq(bookings.ref, next));
    if (!row || row.status === "pending") break;
    first = row;
  }
  // A main room that was moved or refunded leaves its group, but its code must still find the other paid rooms.
  const group = first.groupRef ?? first.ref;
  let rows = await db.select({ b: bookings, room: roomTypes.name, slug: roomTypes.slug }).from(bookings).innerJoin(roomTypes, eq(bookings.roomTypeId, roomTypes.id))
    .where(or(eq(bookings.id, first.id), eq(bookings.groupRef, group)));
  if (!first.groupRef && first.status !== "paid") {
    const others = rows.filter((r) => r.b.id !== first.id && r.b.status === "paid");
    if (others.length) rows = others;
  }
  rows.sort((a, z) => Number(z.b.ref === group) - Number(a.b.ref === group));
  const main = rows[0].b;
  const paid = rows.every((r) => r.b.status === "paid");
  const nights = (Date.parse(main.checkOut) - Date.parse(main.checkIn)) / 86_400_000;
  const perks = rows.map((r) => perksOf(r.b.extras, r.slug, nights));
  const carDays = Math.max(...perks.map((p) => p.carDays)), airport = perks.some((p) => p.airport);
  const deadline = new Date(before(main.checkIn, 2));
  const total = rows.reduce((t, r) => t + r.b.total, 0);
  const policies = rows.map((r): Policy => r.b.extras?.policy ?? { plan: "flex", holiday: false, firstNight: Math.round(r.b.total / nights), bookedAt: r.b.createdAt.toISOString() });
  const refund = rows.reduce((t, r, i) => t + refundFor(policies[i], r.b.total, main.checkIn), 0);
  const kind = kindOf(policies[0]);
  const waiting = await db.select({ status: waitlist.status, room: roomTypes.name }).from(waitlist).innerJoin(roomTypes, eq(waitlist.roomTypeId, roomTypes.id)).where(eq(waitlist.backupRef, main.ref));
  const canCancel = paid && todayInAddis() < main.checkIn;
  const requests = await db.select().from(guestRequests).where(inArray(guestRequests.ref, rows.map((r) => r.b.ref))).orderBy(guestRequests.createdAt);
  return { rows, main, paid, carDays, airport, deadline, total, refund, kind, waiting, canCancel, requests, ids: rows.map((r) => r.b.id) };
}

export type Stay = NonNullable<Awaited<ReturnType<typeof currentStay>>>;
export const stayPaid = (ids: string[]) => and(inArray(bookings.id, ids), eq(bookings.status, "paid"));
