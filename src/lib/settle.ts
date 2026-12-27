import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { verify } from "./chapa";
import { maxBooked } from "./data";
import { notifyStaff, sendConfirmation } from "./email";

// Always asks Chapa itself before giving value; safe to call many times (webhook retries, return page).
// A two-room stay is two bookings and one payment: they are confirmed, or sent to review, together.
export async function settle(txRef: string) {
  const [b] = await db.select().from(bookings).where(eq(bookings.txRef, txRef.replace(/-b$/, "")));
  if (!b) return "unknown";
  if (b.status === "paid" || b.status === "review" || b.cancelledAt) return b.status;
  const v = await verify(b.txRef);
  if (v.status !== "success") return b.status;
  const rows = b.groupRef ? await db.select().from(bookings).where(eq(bookings.groupRef, b.groupRef)) : [b];
  const ids = rows.map((r) => r.id);
  if (v.amount !== rows.reduce((t, r) => t + r.total, 0) || v.currency !== "ETB") {
    await db.update(bookings).set({ status: "review" }).where(inArray(bookings.id, ids));
    await notifyStaff(b.id, "Payment needs review (amount mismatch)");
    return "review";
  }
  const out = await db.transaction(async (tx) => {
    for (const id of [...new Set(rows.map((r) => r.roomTypeId))].sort((a, z) => a - z)) await tx.execute(sql`select pg_advisory_xact_lock(${id})`);
    const cur = await tx.select().from(bookings).where(inArray(bookings.id, ids));
    const done = cur.find((r) => r.id === b.id)!;
    if (done.status === "paid" || done.status === "review") return { status: done.status, moved: false };
    let next: "paid" | "review" = "paid";
    // Paid after the hold lapsed: only confirm if every room is still free, otherwise staff must refund/rebook.
    const lapsed = cur.filter((r) => r.status !== "pending" || r.holdExpiresAt < new Date());
    for (const r of lapsed) {
      const [rt] = await tx.select().from(roomTypes).where(eq(roomTypes.id, r.roomTypeId));
      const wanted = lapsed.filter((o) => o.roomTypeId === r.roomTypeId).length;
      if ((await maxBooked(tx, r.roomTypeId, r.checkIn, r.checkOut)) + wanted > rt.units) next = "review";
    }
    await tx.update(bookings).set({ status: next }).where(inArray(bookings.id, ids));
    return { status: next, moved: true };
  });
  // Only the call that actually moved the booking sends emails, so webhook retries never double-send.
  if (out.moved) for (const r of rows) {
    if (out.status === "paid") await sendConfirmation(r.id);
    await notifyStaff(r.id, out.status === "paid" ? "New booking" : "Paid after the hold expired, needs review");
  }
  return out.status;
}
