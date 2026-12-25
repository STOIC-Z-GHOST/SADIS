import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { guard } from "@/lib/auth";
import { sendConfirmation } from "@/lib/email";

// Staff: (re)send the guest confirmation for a paid booking.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const [b] = await db.select().from(bookings).where(eq(bookings.id, id));
  if (!b || b.status !== "paid") return NextResponse.json({ error: "Only paid bookings get a confirmation email" }, { status: 409 });
  await db.update(bookings).set({ emailSentAt: null }).where(eq(bookings.id, id));
  const ok = await sendConfirmation(id);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "The email could not be sent. Check RESEND_API_KEY and EMAIL_FROM." }, { status: 502 });
}
