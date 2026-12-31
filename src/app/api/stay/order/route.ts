import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { foodOrders } from "@/db/schema";
import { initialize } from "@/lib/chapa";
import { notifyOrder } from "@/lib/email";
import { MENU, priceOrder, served } from "@/lib/menu";
import { addisNow, canOrder, coverFor, lockStay } from "@/lib/orders";
import { currentStay } from "@/lib/stay";

const Body = z.object({
  room: z.string().trim().regex(/^[A-Za-z0-9-]{1,8}$/),
  qty: z.record(z.string(), z.number().int().min(0).max(10)),
  when: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).optional(), // missing means as soon as possible
});
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail("Not allowed", 403);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Enter your room number and check the order.");
  const s = await currentStay();
  if (!s) return fail("Please sign in again.", 401);
  if (!canOrder(s)) return fail("Ordering is open during your stay.", 409);

  const { room, qty, when } = p.data;
  const at = when ?? addisNow(), day = at.slice(0, 10), time = at.slice(11);
  const chosen = MENU.filter((m) => qty[m.id] > 0);
  if (!chosen.length) return fail("Add something to your order.");
  if (when && (when < addisNow(30) || day > s.main.checkOut)) return fail("Choose a time at least 30 minutes from now, within your stay.");
  const closed = chosen.find((m) => !served(m.kind, time));
  if (closed) return fail(`${closed.name} is not served at that time. Choose another time.`);

  const order = await db.transaction(async (tx) => {
    await lockStay(tx, s.main.ref); // two taps cannot use the same free meal
    if ((await tx.select().from(foodOrders).where(eq(foodOrders.ref, s.main.ref))).filter((o) => o.status === "new" || o.status === "unpaid").length >= 6) return null;
    const price = priceOrder(qty, await coverFor(s, day, tx));
    const [row] = await tx.insert(foodOrders).values({
      ref: s.main.ref, txRef: `order-${randomUUID()}`, room, deliverAt: at, asap: !when, total: price.total, status: price.total ? "unpaid" : "new",
      items: price.lines.map(({ id, name, qty, free }) => ({ id, name, qty, free })),
    }).returning();
    return row;
  });
  if (!order) return fail("Please wait for your earlier orders to arrive.", 429);
  if (!order.total) {
    await notifyOrder(order.txRef, "New food order");
    return NextResponse.json({ ok: true });
  }
  try {
    const url = await initialize({ amount: order.total, email: s.main.email, firstName: s.main.firstName, lastName: s.main.lastName, phone: s.main.phone ?? undefined, txRef: order.txRef, ref: s.main.ref, returnPath: `/my-stay/order?paid=${order.txRef}`, description: `Order ${order.id}` });
    return NextResponse.json({ url });
  } catch (e) {
    console.error(e);
    await db.update(foodOrders).set({ status: "cancelled" }).where(eq(foodOrders.id, order.id));
    return fail("Payment could not be started. Please try again.", 502);
  }
}
