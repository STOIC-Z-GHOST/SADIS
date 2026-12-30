// Waitlist: when the preferred room frees up, hold it for the first guest in line for 6 hours.
import { and, asc, eq, inArray, lt, sql } from "drizzle-orm";
import { randomInt, randomUUID } from "crypto";
import { db } from "@/db";
import { bookings, guestRequests, roomTypes, waitlist } from "@/db/schema";
import { initialize } from "./chapa";
import { loadOffers, loadSeasonRates, maxBooked, todayInAddis } from "./data";
import { sendConfirmation, sendOffer } from "./email";
import { sign } from "./elite";
import { etb } from "./fmt";
import { stayExtras } from "./perks";
import { quote } from "./pricing";
import { tierOf } from "./tier";
import { before } from "./rates";
import { roomInfo } from "./room-info";

export async function offerFreed() {
  await db.update(waitlist).set({ status: "expired" }).where(and(eq(waitlist.status, "offered"), lt(waitlist.offerExpiresAt, new Date())));
  const queue = await db.select().from(waitlist).where(eq(waitlist.status, "waiting")).orderBy(asc(waitlist.createdAt), asc(waitlist.id)).limit(50);
  for (const w of queue) {
    const [b] = await db.select().from(bookings).where(eq(bookings.ref, w.backupRef));
    const dead = !b || b.status === "cancelled" || b.status === "expired" || (b.status === "pending" && b.holdExpiresAt < new Date());
    if (dead || Date.now() > before(b.checkIn, 2)) { await db.update(waitlist).set({ status: dead ? "left" : "expired" }).where(eq(waitlist.id, w.id)); continue; }
    if (b.status !== "paid" || !b.extras) continue;
    const offer = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(${w.roomTypeId})`);
      const [still] = await tx.select().from(waitlist).where(and(eq(waitlist.id, w.id), eq(waitlist.status, "waiting")));
      const [rt] = await tx.select().from(roomTypes).where(eq(roomTypes.id, w.roomTypeId));
      if (!still || !rt?.active || (await maxBooked(tx, rt.id, b.checkIn, b.checkOut)) >= rt.units) return null;
      const x0 = b.extras!, ages = x0.childAges, party = { tier: tierOf(rt), adults: b.guests - ages.length, ages };
      const price = quote(b.checkIn, b.checkOut, rt.baseRate, await loadSeasonRates(tx, rt.id), Number(process.env.TAX_RATE ?? 0.18), undefined, { today: todayInAddis(), offers: await loadOffers(tx), elite: x0.choices?.elite });
      const x = stayExtras([party], price.nights, x0.choices ?? {});
      const sub = price.subtotal + x.total, tax = Math.round(sub * price.taxRate);
      const ref = "SD-" + Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
      const until = new Date(Date.now() + 6 * 3_600_000);
      await tx.insert(bookings).values({
        ref, txRef: `sadis-${randomUUID()}`, roomTypeId: rt.id, checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests, firstName: b.firstName, lastName: b.lastName, email: b.email, phone: b.phone, notes: b.notes,
        total: sub + tax, credit: Math.min(b.total, sub + tax), breakfast: true, bedType: rt.bedChoice ? (b.bedType ?? "king") : null, holdExpiresAt: until,
        offers: price.applied.map((a) => a.title).join(", ") || null,
        extras: { ...x0, price: { nights: price.nights, rooms: price.rooms, discount: price.discount, tax }, perks: x.rooms[0].perks, included: x.rooms[0].included, lines: x.rooms[0].lines,
          policy: { plan: "flex", holiday: price.holiday, firstNight: Math.round(price.lines[0].rate * (1 - price.discount / price.rooms) * (1 + price.taxRate)), bookedAt: x0.policy?.bookedAt ?? b.createdAt.toISOString() } },
      });
      await tx.update(waitlist).set({ status: "offered", offeredRef: ref, offerExpiresAt: until }).where(eq(waitlist.id, w.id));
      return { ref, room: rt.name };
    });
    if (offer) await sendOffer(b.email, offer.room, `${process.env.SITE_URL}/waitlist/${offer.ref}?t=${sign(`offer:${offer.ref}`, 360)}`, offer.ref).catch(console.error);
  }
}

export async function loadOffer(ref: string) {
  const [w] = await db.select().from(waitlist).where(eq(waitlist.offeredRef, ref));
  if (!w || w.status !== "offered" || !w.offerExpiresAt || w.offerExpiresAt < new Date()) return null;
  const [b] = await db.select().from(bookings).where(eq(bookings.ref, ref));
  const [backup] = await db.select().from(bookings).where(eq(bookings.ref, w.backupRef));
  if (!b || b.status !== "pending" || !backup || backup.status !== "paid") return null;
  const [rt] = await db.select().from(roomTypes).where(eq(roomTypes.id, b.roomTypeId));
  return { w, b, backup, room: rt.name, max: roomInfo(rt.slug).max, due: b.total - b.credit, back: backup.total - b.credit };
}

export async function keepBackup(ref: string) {
  await db.update(waitlist).set({ status: "left" }).where(eq(waitlist.offeredRef, ref));
  await db.update(bookings).set({ status: "cancelled" }).where(and(eq(bookings.ref, ref), eq(bookings.status, "pending")));
}

// Returns where to send the guest next, or null if the offer has ended.
export async function acceptOffer(ref: string) {
  const o = await loadOffer(ref);
  if (!o) return null;
  if (o.due > 0) {
    if (o.w.checkoutUrl) return o.w.checkoutUrl; // Chapa allows one checkout per reference
    const url = await initialize({ amount: o.due, email: o.b.email, firstName: o.b.firstName, lastName: o.b.lastName, phone: o.b.phone ?? undefined, txRef: o.b.txRef, ref });
    await db.update(waitlist).set({ checkoutUrl: url }).where(eq(waitlist.id, o.w.id));
    return url;
  }
  // Nothing more to pay: switch now and record any money to return.
  const moved = await db.transaction(async (tx) => {
    const gone = await tx.update(bookings).set({ status: "cancelled", cancelledAt: new Date() }).where(and(eq(bookings.id, o.backup.id), eq(bookings.status, "paid"))).returning();
    if (!gone.length) return false;
    await tx.update(bookings).set({ status: "paid" }).where(eq(bookings.id, o.b.id));
    await tx.update(waitlist).set({ status: "done" }).where(eq(waitlist.id, o.w.id));
    if (o.back > 0) await tx.insert(guestRequests).values({ ref, kind: "refund", detail: `Room switch, refund ${etb(o.back)}`, at: todayInAddis() });
    return true;
  });
  if (!moved) return null;
  await sendConfirmation(o.b.id);
  await offerFreed();
  return `${process.env.SITE_URL}/booking/${ref}`;
}

// The guest cancelled: leave the queue and release any room being held for them.
export async function dropWaitlist(backupRefs: string[]) {
  const rows = await db.update(waitlist).set({ status: "left" }).where(and(inArray(waitlist.backupRef, backupRefs), inArray(waitlist.status, ["waiting", "offered"]))).returning();
  for (const w of rows) if (w.offeredRef) await db.update(bookings).set({ status: "cancelled" }).where(and(eq(bookings.ref, w.offeredRef), eq(bookings.status, "pending")));
}
