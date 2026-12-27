// Rules for "My stay": who is signed in, what they may ask for, and cancelling.
import { and, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { bookings, guestRequests, roomTypes } from "@/db/schema";
import { todayInAddis } from "./data";
import { emailFromToken } from "./elite";

export const COOKIE = "stay"; // signed "stay:REF", one hour

export async function currentStay() {
  const value = emailFromToken((await cookies()).get(COOKIE)?.value);
  if (!value?.startsWith("stay:")) return null;
  const [first] = await db.select().from(bookings).where(eq(bookings.ref, value.slice(5)));
  if (!first) return null;
  const rows = await db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(bookings.roomTypeId, roomTypes.id))
    .where(first.groupRef ? eq(bookings.groupRef, first.groupRef) : eq(bookings.id, first.id));
  rows.sort((a, z) => Number(z.b.ref === (first.groupRef ?? first.ref)) - Number(a.b.ref === (first.groupRef ?? first.ref)));
  const main = rows[0].b;
  const extras = rows.map((r) => r.b.extras);
  const labels = extras.flatMap((x) => x?.lines.map((l) => l.label) ?? []);
  const included = extras.flatMap((x) => x?.included ?? []);
  const paid = rows.every((r) => r.b.status === "paid");
  const nights = (Date.parse(main.checkOut) - Date.parse(main.checkIn)) / 86_400_000;
  const carDays = included.some((t) => t.startsWith("Dedicated car")) ? nights + 1 : Number(labels.map((l) => l.match(/City Chauffeur, (\d+) day/)?.[1]).find(Boolean) ?? 0);
  const airport = included.some((t) => t.startsWith("Airport")) || labels.some((l) => l.includes("Airport pickup"));
  // Free until 2:00 PM Addis (11:00 UTC) two days before arrival.
  const deadline = new Date(Date.parse(`${main.checkIn}T11:00:00Z`) - 2 * 86_400_000);
  const total = rows.reduce((t, r) => t + r.b.total, 0);
  const firstNight = rows.reduce((t, r) => {
    const p = r.b.extras?.price;
    return t + (p ? Math.round(((p.rooms - p.discount) / p.nights) * (1 + p.tax / Math.max(1, r.b.total - p.tax))) : Math.round(r.b.total / nights));
  }, 0);
  const refund = Date.now() <= deadline.getTime() ? total : Math.max(0, total - firstNight);
  const canCancel = paid && todayInAddis() < main.checkIn;
  const requests = await db.select().from(guestRequests).where(inArray(guestRequests.ref, rows.map((r) => r.b.ref))).orderBy(guestRequests.createdAt);
  return { rows, main, paid, carDays, airport, deadline, total, refund, canCancel, requests, ids: rows.map((r) => r.b.id) };
}

export type Stay = NonNullable<Awaited<ReturnType<typeof currentStay>>>;
export const stayPaid = (ids: string[]) => and(inArray(bookings.id, ids), eq(bookings.status, "paid"));
