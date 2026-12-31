// Keeps a multi-room stay together when one of its rooms is moved or refunded.
import { and, eq, ne } from "drizzle-orm";
import type { db } from "@/db";
import { bookings, foodOrders, guestRequests } from "@/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Takes the old booking out of its stay and, after a move, puts the new one in its place.
export async function regroup(tx: Tx, oldId: string, newId?: string) {
  const [old] = await tx.select().from(bookings).where(eq(bookings.id, oldId));
  if (!old?.groupRef) return;
  await tx.update(bookings).set({ groupRef: null }).where(eq(bookings.id, old.id));
  if (newId) {
    const [next] = await tx.update(bookings).set({ groupRef: old.groupRef }).where(eq(bookings.id, newId)).returning();
    // Car, flight and food requests follow the guest to the new room's reference.
    await tx.update(guestRequests).set({ ref: next.ref }).where(and(eq(guestRequests.ref, old.ref), ne(guestRequests.kind, "refund")));
    await tx.update(foodOrders).set({ ref: next.ref }).where(eq(foodOrders.ref, old.ref));
  }
  const rows = await tx.select().from(bookings).where(eq(bookings.groupRef, old.groupRef));
  for (const r of rows)
    if (r.extras) await tx.update(bookings).set({ extras: { ...r.extras, partner: rows.filter((o) => o.id !== r.id).map((o) => o.ref).join(", ") || undefined } }).where(eq(bookings.id, r.id));
}
