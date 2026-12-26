import { NextResponse } from "next/server";
import { db } from "@/db";
import { roomInfo } from "@/lib/room-info";
import { quote } from "@/lib/pricing";
import { loadOffers, loadSeasonRates, maxBooked, orderedRoomTypes, todayInAddis } from "@/lib/data";

const D = /^\d{4}-\d{2}-\d{2}$/;

// Room cards for a stay, with offers already applied. Never exposes how many rooms exist, only whether the dates are open.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const [checkIn, checkOut] = [q.get("in") ?? "", q.get("out") ?? ""];
  const guests = Math.min(8, Math.max(1, Number(q.get("guests")) || 2));
  if (!D.test(checkIn) || !D.test(checkOut) || checkIn < todayInAddis()) return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  const taxRate = Number(process.env.TAX_RATE ?? 0.18);
  try {
    const ctx = { today: todayInAddis(), offers: await loadOffers(db) };
    const rooms = await Promise.all((await orderedRoomTypes(db)).map(async (rt) => {
      const seasons = await loadSeasonRates(db, rt.id);
      const plain = quote(checkIn, checkOut, rt.baseRate, seasons, taxRate, { guests, breakfastRate: 0 }, ctx);
      const withBf = quote(checkIn, checkOut, rt.baseRate, seasons, taxRate, { guests, breakfastRate: rt.breakfastRate }, ctx);
      const free = rt.units - (await maxBooked(db, rt.id, checkIn, checkOut));
      return {
        slug: rt.slug, name: rt.name, blurb: rt.blurb, bedChoice: rt.bedChoice, breakfastRate: rt.breakfastRate, photo: rt.photo,
        nights: plain.nights, roomsTotal: plain.rooms, avgRate: Math.round(plain.rooms / plain.nights), available: free > 0 && guests <= roomInfo(rt.slug).max, maxGuests: roomInfo(rt.slug).max,
        totalNoBf: plain.total, totalBf: withBf.total, offers: plain.applied.map((a) => a.title),
        bfOffers: withBf.applied.filter((a) => a.kind === "weekend_breakfast").map((a) => a.title), freeBfGuests: plain.freeBfGuests,
      };
    }));
    return NextResponse.json({ taxRate, rooms });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
