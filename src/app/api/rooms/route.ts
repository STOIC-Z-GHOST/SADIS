import { NextResponse } from "next/server";
import { db } from "@/db";
import { quote } from "@/lib/pricing";
import { loadSeasonRates, maxBooked, orderedRoomTypes, todayInAddis } from "@/lib/data";

const D = /^\d{4}-\d{2}-\d{2}$/;

// Room cards for a stay. Never exposes how many rooms exist, only whether the dates are open.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const [checkIn, checkOut] = [q.get("in") ?? "", q.get("out") ?? ""];
  if (!D.test(checkIn) || !D.test(checkOut) || checkIn < todayInAddis()) return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  try {
    const rooms = await Promise.all((await orderedRoomTypes(db)).map(async (rt) => {
      const p = quote(checkIn, checkOut, rt.baseRate, await loadSeasonRates(db, rt.id), 0);
      const free = rt.units - (await maxBooked(db, rt.id, checkIn, checkOut));
      return { slug: rt.slug, name: rt.name, blurb: rt.blurb, bedChoice: rt.bedChoice, breakfastRate: rt.breakfastRate,
        nights: p.nights, roomsTotal: p.rooms, avgRate: Math.round(p.rooms / p.nights), available: free > 0 };
    }));
    return NextResponse.json({ taxRate: Number(process.env.TAX_RATE ?? 0.18), rooms });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
