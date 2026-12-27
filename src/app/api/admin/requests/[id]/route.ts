import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { guestRequests } from "@/db/schema";
import { guard } from "@/lib/auth";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const id = Number((await ctx.params).id);
  const p = z.object({ status: z.enum(["confirmed", "declined", "done"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success || !Number.isInteger(id)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await db.update(guestRequests).set({ status: p.data.status }).where(eq(guestRequests.id, id));
  return NextResponse.json({ ok: true });
}
