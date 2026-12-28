import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { foodOrders } from "@/db/schema";
import { verify } from "./chapa";
import { MENU, type Cover } from "./menu";
import type { Stay } from "./stay";

export const addisNow = (plusMinutes = 0) => new Date(Date.now() + (180 + plusMinutes) * 60_000).toISOString().slice(0, 16);
export const canOrder = (s: Stay) => s.paid && addisNow().slice(0, 10) >= s.main.checkIn && addisNow().slice(0, 10) <= s.main.checkOut;

type Q = Pick<typeof db, "select">;
const active = async (q: Q, refs: string[]) =>
  (await q.select().from(foodOrders).where(inArray(foodOrders.ref, refs)))
    // An unpaid order keeps its free meals reserved for 30 minutes only.
    .filter((o) => o.status !== "cancelled" && (o.status !== "unpaid" || o.createdAt.getTime() > Date.now() - 30 * 60_000));

// What is still free on a given day. Breakfast: mornings after a night. Lunch and dinner: days with a night booked.
export async function coverFor(s: Stay, day: string, q: Q = db): Promise<Cover> {
  const { checkIn, checkOut } = s.main;
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000;
  let breakfast = 0, mains = 0;
  for (const { b } of s.rows) {
    const x = b.extras, under5 = x?.childAges.filter((a) => a < 5).length ?? 0;
    const bought = x?.lines.some((l) => l.amount > 0 && l.label.includes("Lunch and dinner"));
    const all = bought || x?.included.some((t) => t === "Lunch and dinner" || t.startsWith("Lunch and dinner (room"));
    if (day > checkIn && day <= checkOut) breakfast += b.guests;
    if (day >= checkIn && day < checkOut) mains += 2 * (all ? b.guests : under5);
    if (!all && nights >= 5 && day === checkIn) mains += b.guests - under5; // welcome dinner
  }
  const used = (await active(q, s.rows.map((r) => r.b.ref))).filter((o) => o.deliverAt.slice(0, 10) === day).flatMap((o) => o.items);
  const spent = (kind: string) => used.filter((i) => MENU.find((m) => m.id === i.id)?.kind === kind).reduce((t, i) => t + i.free, 0);
  return {
    breakfast: Math.max(0, breakfast - spent("breakfast")),
    mains: Math.max(0, mains - spent("main")),
    suite: s.rows.every((r) => /Executive|Diplomatic|Presidential/.test(r.room)),
    breakfastDelivery: s.rows.some((r) => r.b.extras?.lines.some((l) => l.label.includes("In-room breakfast"))),
  };
}

export async function lockStay(tx: { execute: typeof db.execute }, ref: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${ref}))`);
}

// Payment for an order: confirmed only after asking Chapa.
export async function settleOrder(txRef: string) {
  const [o] = await db.select().from(foodOrders).where(eq(foodOrders.txRef, txRef));
  if (!o || o.status !== "unpaid") return;
  const v = await verify(txRef);
  if (v.status === "success" && v.currency === "ETB" && v.amount === o.total)
    await db.update(foodOrders).set({ status: "new" }).where(and(eq(foodOrders.id, o.id), eq(foodOrders.status, "unpaid")));
}
