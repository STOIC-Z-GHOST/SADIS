import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { guard } from "@/lib/auth";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  return NextResponse.json({ offers: await db.select().from(offers).orderBy(asc(offers.sort), asc(offers.id)) });
}

const Body = z.object({
  offers: z.array(z.object({
    id: z.number().int().optional(), kind: z.enum(["long_stay", "early_booking", "weekend_breakfast"]),
    title: z.string().trim().min(1, "Every offer needs a title").max(60), description: z.string().trim().max(200),
    percent: z.number().int().min(0).max(90), minNights: z.number().int().min(0).max(365), daysAhead: z.number().int().min(0).max(730),
    freeGuests: z.number().int().min(0).max(8), active: z.boolean(),
  })).max(20),
});

// Saves the whole list: edits, additions and removals in one go.
export async function PUT(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Please check the numbers" }, { status: 400 });
  await db.transaction(async (tx) => {
    const keep = p.data.offers.map((o) => o.id).filter((id): id is number => !!id);
    if (keep.length) await tx.delete(offers).where(notInArray(offers.id, keep)); else await tx.delete(offers);
    for (const [i, { id, ...o }] of p.data.offers.entries()) {
      if (id) await tx.update(offers).set({ ...o, sort: i }).where(eq(offers.id, id));
      else await tx.insert(offers).values({ ...o, sort: i });
    }
  });
  return NextResponse.json({ ok: true });
}
