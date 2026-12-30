import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roomTypes } from "@/db/schema";
import { emailFromToken, isElite } from "@/lib/elite";
import { tierOf } from "@/lib/tier";
import { quote } from "@/lib/pricing";
import { loadOffers, loadSeasonRates, maxBooked, todayInAddis } from "@/lib/data";

const D = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const [slug, checkIn, checkOut] = [q.get("room"), q.get("in"), q.get("out")];
  const guests = Math.min(8, Math.max(1, Number(q.get("guests")) || 2));
  if (!slug || !checkIn || !checkOut || !D.test(checkIn) || !D.test(checkOut) || checkIn < todayInAddis())
    return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  const [rt] = await db.select().from(roomTypes).where(eq(roomTypes.slug, slug));
  if (!rt || !rt.active) return NextResponse.json({ error: "Unknown room" }, { status: 404 });
  try {
    const email = emailFromToken(req.headers.get("x-perks"));
    const elite = !!email && (await isElite(email));
    const price = quote(checkIn, checkOut, rt.baseRate, await loadSeasonRates(db, rt.id), Number(process.env.TAX_RATE ?? 0.18),
      { guests, breakfastRate: q.get("bf") === "1" ? rt.breakfastRate : 0 }, { today: todayInAddis(), offers: await loadOffers(db), elite, nonref: q.get("plan") === "nonref" });
    const free = rt.units - (await maxBooked(db, rt.id, checkIn, checkOut));
    return NextResponse.json({ ...price, currency: "ETB", available: free > 0, room: { tier: tierOf(rt), name: rt.name, bedChoice: rt.bedChoice } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
