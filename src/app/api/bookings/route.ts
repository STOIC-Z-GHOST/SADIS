import { roomInfo } from "@/lib/room-info";
import { NextResponse } from "next/server";
import { z } from "zod";
import { randomInt, randomUUID } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { quote } from "@/lib/pricing";
import { loadOffers, loadSeasonRates, maxBooked, todayInAddis } from "@/lib/data";
import { initialize } from "@/lib/chapa";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Body = z.object({
  room: z.string(), checkIn: date, checkOut: date, guests: z.number().int().min(1).max(8), bed: z.enum(["king", "twin"]).optional(), breakfast: z.boolean().optional(),
  firstName: z.string().trim().min(1).max(60), lastName: z.string().trim().min(1).max(60),
  email: z.string().email().max(120), phone: z.string().max(20).optional(), notes: z.string().max(500).optional(),
});
const HOLD_MINUTES = 30;
const ref = () => "SD-" + Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your details" }, { status: 400 });
  const b = parsed.data;
  if (b.checkIn < todayInAddis()) return NextResponse.json({ error: "Check-in is in the past" }, { status: 400 });

  // Price is always computed here from the database; the browser never sends an amount.
  const result = await db.transaction(async (tx) => {
    const [rt] = await tx.select().from(roomTypes).where(eq(roomTypes.slug, b.room));
    if (!rt || !rt.active) return { error: "Unknown room", status: 404 as const };
    if (b.guests > roomInfo(rt.slug).max) return { error: `This room fits up to ${roomInfo(rt.slug).max} guests`, status: 400 as const };
    await tx.execute(sql`select pg_advisory_xact_lock(${rt.id})`); // one booking at a time per room type
    let price;
    try {
      price = quote(b.checkIn, b.checkOut, rt.baseRate, await loadSeasonRates(tx, rt.id), Number(process.env.TAX_RATE ?? 0.18), { guests: b.guests, breakfastRate: b.breakfast ? rt.breakfastRate : 0 }, { today: todayInAddis(), offers: await loadOffers(tx) });
    } catch (e) {
      return { error: (e as Error).message, status: 400 as const };
    }
    if ((await maxBooked(tx, rt.id, b.checkIn, b.checkOut)) >= rt.units)
      return { error: "Those dates are no longer available", status: 409 as const };
    const [row] = await tx.insert(bookings).values({
      ref: ref(), txRef: `sadis-${randomUUID()}`, roomTypeId: rt.id, checkIn: b.checkIn, checkOut: b.checkOut,
      guests: b.guests, firstName: b.firstName, lastName: b.lastName, email: b.email, phone: b.phone, notes: b.notes,
      total: price.total, offers: price.applied.length ? price.applied.map((a) => a.title).join(", ") : null, bedType: rt.bedChoice ? (b.bed ?? "king") : null, breakfast: !!b.breakfast && rt.breakfastRate > 0, holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
    }).returning();
    return { row };
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

  const { row } = result;
  try {
    const checkoutUrl = await initialize({ amount: row.total, email: row.email, firstName: row.firstName, lastName: row.lastName, phone: row.phone ?? undefined, txRef: row.txRef, ref: row.ref });
    return NextResponse.json({ ref: row.ref, total: row.total, checkoutUrl });
  } catch (e) {
    console.error(e);
    await db.update(bookings).set({ status: "cancelled" }).where(eq(bookings.id, row.id)); // free the dates right away
    return NextResponse.json({ error: "Payment could not be started. Please try again." }, { status: 502 });
  }
}
