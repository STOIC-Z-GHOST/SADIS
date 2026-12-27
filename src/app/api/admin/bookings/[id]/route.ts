import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { guard } from "@/lib/auth";
import { dropWaitlist, offerFreed } from "@/lib/waitlist";
import { sendConfirmation } from "@/lib/email";

const FROM = { paid: ["pending", "review"], cancelled: ["pending", "review", "paid"] } as const;

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const p = z.object({ status: z.enum(["paid", "cancelled"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success || !z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const [b] = await db.select().from(bookings).where(eq(bookings.id, id));
  if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(FROM[p.data.status] as readonly string[]).includes(b.status)) return NextResponse.json({ error: `A ${b.status} booking cannot be set to ${p.data.status}` }, { status: 409 });
  await db.update(bookings).set({ status: p.data.status, ...(p.data.status === "cancelled" && b.status === "paid" ? { cancelledAt: new Date() } : {}) }).where(eq(bookings.id, id));
  if (p.data.status === "paid") await sendConfirmation(id);
  else { await dropWaitlist([b.ref]); await offerFreed().catch(console.error); }
  return NextResponse.json({ ok: true });
}
