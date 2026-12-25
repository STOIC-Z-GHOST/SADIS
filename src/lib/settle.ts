import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { verify } from "./chapa";
import { maxBooked } from "./data";
import { notifyStaff, sendConfirmation } from "./email";

// Always asks Chapa itself before giving value; safe to call many times (webhook retries, return page).
export async function settle(txRef: string) {
  const [b] = await db.select().from(bookings).where(eq(bookings.txRef, txRef));
  if (!b) return "unknown";
  if (b.status === "paid" || b.status === "review") return b.status;
  const v = await verify(txRef);
  if (v.status !== "success") return b.status;
  if (v.amount !== b.total || v.currency !== "ETB") {
    await db.update(bookings).set({ status: "review" }).where(eq(bookings.id, b.id));
    await notifyStaff(b.id, "Payment needs review (amount mismatch)");
    return "review";
  }
  const out = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${b.roomTypeId})`);
    const [cur] = await tx.select().from(bookings).where(eq(bookings.id, b.id));
    if (cur.status === "paid" || cur.status === "review") return { status: cur.status, moved: false };
    let next: "paid" | "review" = "paid";
    if (cur.status !== "pending" || cur.holdExpiresAt < new Date()) {
      // Paid after the hold lapsed: only confirm if a unit is still free, otherwise staff must refund/rebook.
      const [rt] = await tx.select().from(roomTypes).where(eq(roomTypes.id, cur.roomTypeId));
      if ((await maxBooked(tx, cur.roomTypeId, cur.checkIn, cur.checkOut)) >= rt.units) next = "review";
    }
    await tx.update(bookings).set({ status: next }).where(eq(bookings.id, cur.id));
    return { status: next, moved: true };
  });
  // Only the call that actually moved the booking sends emails, so webhook retries never double-send.
  if (out.moved) {
    if (out.status === "paid") await sendConfirmation(b.id);
    await notifyStaff(b.id, out.status === "paid" ? "New booking" : "Paid after the hold expired, needs review");
  }
  return out.status;
}
