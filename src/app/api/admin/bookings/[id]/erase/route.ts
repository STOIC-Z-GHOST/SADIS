import { and, eq, inArray, notInArray, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, foodOrders, guestRequests, perkCodes } from "@/db/schema";
import { guard } from "@/lib/auth";
import { todayInAddis } from "@/lib/data";

// Removes a guest's personal details from all their bookings. Amounts, dates and references stay for the accounts.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;
  const fail = (error: string) => NextResponse.json({ error }, { status: 409 });
  const [one] = await db.select().from(bookings).where(eq(bookings.id, id));
  if (!one) return fail("Booking not found.");
  // Older bookings may have capitals, so match without case.
  const email = one.email.trim().toLowerCase();
  const all = await db.select().from(bookings).where(sql`lower(trim(${bookings.email})) = ${email}`);
  const refs = all.map((b) => b.ref);
  // An unpaid checkout whose hold has run out is not a stay.
  if (all.some((b) => (["paid", "review"].includes(b.status) || (b.status === "pending" && b.holdExpiresAt > new Date())) && b.checkOut > todayInAddis())) return fail("This guest has a current or upcoming stay. Delete after it ends or is cancelled.");
  const open = await db.select().from(guestRequests).where(and(inArray(guestRequests.ref, refs), eq(guestRequests.kind, "refund"), notInArray(guestRequests.status, ["done", "declined"])));
  if (open.length) return fail("A refund is still open for this guest. Settle it first.");
  await db.transaction(async (tx) => {
    for (const b of all)
      await tx.update(bookings).set({ firstName: "Deleted", lastName: "guest", email: `deleted-${b.id}@invalid`, phone: null, notes: null, extras: b.extras ? { ...b.extras, flight: undefined, arrival: undefined, childAges: [], crib: undefined } : null }).where(eq(bookings.id, b.id));
    await tx.update(guestRequests).set({ detail: "Removed" }).where(and(inArray(guestRequests.ref, refs), notInArray(guestRequests.kind, ["refund"])));
    await tx.update(foodOrders).set({ room: "-" }).where(inArray(foodOrders.ref, refs));
    // Codes are keyed by the email, or by "stay:REF:email".
    await tx.delete(perkCodes).where(or(eq(perkCodes.email, email), inArray(perkCodes.email, refs.map((r) => `stay:${r}:${email}`))));
  });
  return NextResponse.json({ ok: true });
}
