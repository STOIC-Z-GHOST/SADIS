// "Room unavailable": the guest picks a full refund, or another room at 15% off its price with tax. Only the difference moves.
import { and, eq, ne, sql } from "drizzle-orm";
import { randomInt, randomUUID } from "crypto";
import { db } from "@/db";
import { bookings, guestRequests, relocations, roomTypes } from "@/db/schema";
import { initialize } from "./chapa";
import { loadOffers, loadSeasonRates, maxBooked, orderedRoomTypes, todayInAddis } from "./data";
import { notifyStaff, sendConfirmation, sendUnavailable } from "./email";
import { sign } from "./elite";
import { etb, stay } from "./fmt";
import { stayExtras, type Extras } from "./perks";
import { quote } from "./pricing";
import { fits, infoOf } from "./room-info";
import { tierOf } from "./tier";
import { regroup } from "./group-link";
import { dropWaitlist } from "./waitlist";

export const OFF = 0.15;
type Booking = typeof bookings.$inferSelect;

export async function offerMove(id: string) {
  const [b] = await db.select().from(bookings).where(eq(bookings.id, id));
  if (!b || b.status !== "paid" || b.checkOut <= todayInAddis()) return false;
  const [old] = await db.select().from(relocations).where(eq(relocations.ref, b.ref));
  if (old && old.status !== "open") return false;
  if (!old) await db.insert(relocations).values({ ref: b.ref });
  const [rt] = await db.select().from(roomTypes).where(eq(roomTypes.id, b.roomTypeId));
  const link = `${process.env.SITE_URL}/move/${b.ref}?t=${sign(`move:${b.ref}`, 7 * 24 * 60)}`;
  return sendUnavailable(b.email, { name: b.firstName, room: rt.name, dates: stay(b.checkIn, b.checkOut), ref: b.ref, link });
}

// The booking behind a link, only while its one choice is still unused.
export async function loadMove(ref: string) {
  const [m] = await db.select().from(relocations).where(eq(relocations.ref, ref));
  const [b] = await db.select().from(bookings).where(eq(bookings.ref, ref));
  if (!m || m.status !== "open" || !b || b.status !== "paid") return null;
  const [rt] = await db.select().from(roomTypes).where(eq(roomTypes.id, b.roomTypeId));
  return { b, room: rt };
}

async function priceFor(q: Parameters<typeof maxBooked>[0], b: Booking, from: { id: number; baseRate: number }, rt: typeof roomTypes.$inferSelect) {
  const ages = b.extras?.childAges ?? [], adults = b.guests - ages.length, choices = b.extras?.choices ?? {};
  if (rt.id === from.id || !rt.active || !fits(infoOf(rt), adults, ages) || (await maxBooked(q, rt.id, b.checkIn, b.checkOut)) >= rt.units) return null;
  const price = quote(b.checkIn, b.checkOut, rt.baseRate, await loadSeasonRates(q, rt.id), Number(process.env.TAX_RATE ?? 0.18), undefined, { today: todayInAddis(), offers: await loadOffers(q), elite: choices.elite });
  const x = stayExtras([{ tier: tierOf(rt), adults, ages }], price.nights, choices);
  const sub = price.subtotal + x.total, tax = Math.round(sub * price.taxRate), full = sub + tax;
  const total = Math.round(full * (1 - OFF)); // off the price with tax, like the amount already paid
  const voucherDays = rt.baseRate < from.baseRate && !x.rooms[0].perks.meals ? Math.min(2, price.nights) : 0;
  return { rt, price, x, tax, full, total, difference: total - b.total, voucherDays };
}

export async function moveOptions(b: Booking, from: { id: number; baseRate: number }) {
  const all = await Promise.all((await orderedRoomTypes(db)).map((rt) => priceFor(db, b, from, rt)));
  return all.flatMap((o) => (o ? [o] : []));
}

export async function takeRefund(ref: string) {
  const m = await loadMove(ref);
  if (!m) return false;
  const done = await db.transaction(async (tx) => {
    const used = await tx.update(relocations).set({ status: "refunded" }).where(and(eq(relocations.ref, ref), eq(relocations.status, "open"))).returning();
    const gone = used.length ? await tx.update(bookings).set({ status: "cancelled", cancelledAt: new Date() }).where(and(eq(bookings.id, m.b.id), eq(bookings.status, "paid"))).returning() : [];
    if (!gone.length) return false;
    await regroup(tx, m.b.id);
    await tx.insert(guestRequests).values({ ref, kind: "refund", detail: `Room unavailable, full refund ${etb(m.b.total)}`, at: todayInAddis() });
    return true;
  });
  if (done) { await dropWaitlist([ref]); await notifyStaff(m.b.id, `Room unavailable: guest chose a refund of ${etb(m.b.total)}`); }
  return done;
}

// Returns the next page for the guest, or null if the link or the room is no longer available.
export async function takeRoom(ref: string, slug: string) {
  const m = await loadMove(ref);
  if (!m) return null;
  const { b } = m;
  const made = await db.transaction(async (tx) => {
    const [rt] = await tx.select().from(roomTypes).where(eq(roomTypes.slug, slug));
    if (!rt) return null;
    await tx.execute(sql`select pg_advisory_xact_lock(${rt.id})`);
    const [open] = await tx.select().from(relocations).where(and(eq(relocations.ref, ref), eq(relocations.status, "open")));
    // An earlier unpaid attempt stops holding its room.
    await tx.update(bookings).set({ status: "cancelled" }).where(and(eq(bookings.status, "pending"), ne(bookings.id, b.id), sql`${bookings.extras}->>'movedFrom' = ${ref}`));
    const o = open ? await priceFor(tx, b, m.room, rt) : null;
    if (!o) return null;
    const now = o.difference <= 0;
    const newRef = "SD-" + Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
    const extras: Extras = {
      ...b.extras, childAges: b.extras?.childAges ?? [], perks: o.x.rooms[0].perks, included: o.x.rooms[0].included, lines: o.x.rooms[0].lines, movedFrom: ref,
      apology: o.full - o.total, voucherDays: o.voucherDays || undefined, partner: undefined, connecting: undefined,
      price: { nights: o.price.nights, rooms: o.price.rooms, discount: o.price.discount, tax: o.tax },
      policy: { plan: "flex", holiday: o.price.holiday, firstNight: Math.round(o.total / o.price.nights), bookedAt: b.extras?.policy?.bookedAt ?? b.createdAt.toISOString() },
    };
    if (now) {
      const gone = await tx.update(bookings).set({ status: "cancelled", cancelledAt: new Date() }).where(and(eq(bookings.id, b.id), eq(bookings.status, "paid"))).returning();
      if (!gone.length) return null;
    }
    const [row] = await tx.insert(bookings).values({
      ref: newRef, txRef: `sadis-${randomUUID()}`, roomTypeId: rt.id, checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests, firstName: b.firstName, lastName: b.lastName,
      email: b.email, phone: b.phone, notes: b.notes, total: o.total, credit: Math.min(b.total, o.total), breakfast: true, bedType: rt.bedChoice ? (b.bedType ?? "king") : null,
      offers: o.price.applied.map((a) => a.title).join(", ") || null, extras, status: now ? "paid" : "pending", holdExpiresAt: new Date(Date.now() + 30 * 60_000),
    }).returning();
    if (now) {
      await regroup(tx, b.id, row.id);
      await tx.update(relocations).set({ status: "moved", newRef }).where(eq(relocations.ref, ref));
      if (o.difference < 0) await tx.insert(guestRequests).values({ ref: newRef, kind: "refund", detail: `Room change, refund ${etb(-o.difference)}`, at: todayInAddis() });
    }
    return { row, due: o.difference };
  });
  if (!made) return null;
  if (made.due <= 0) {
    await dropWaitlist([ref]);
    await sendConfirmation(made.row.id);
    await notifyStaff(made.row.id, `Guest moved from ${ref}`);
    return `${process.env.SITE_URL}/booking/${made.row.ref}`;
  }
  return initialize({ amount: made.due, email: b.email, firstName: b.firstName, lastName: b.lastName, phone: b.phone ?? undefined, txRef: made.row.txRef, ref: made.row.ref });
}
