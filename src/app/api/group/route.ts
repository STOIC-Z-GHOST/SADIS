import { NextResponse } from "next/server";
import { db } from "@/db";
import { loadOffers, loadSeasonRates, maxBooked, orderedRoomTypes, todayInAddis } from "@/lib/data";
import { groupOptions } from "@/lib/group";
import { agesFrom } from "@/lib/perks";
import { quote } from "@/lib/pricing";
import { infoOf } from "@/lib/room-info";

const D = /^\d{4}-\d{2}-\d{2}$/;

// Room combinations for these dates. Never exposes how many rooms exist.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const [checkIn, checkOut] = [q.get("in") ?? "", q.get("out") ?? ""];
  if (!D.test(checkIn) || !D.test(checkOut) || checkIn < todayInAddis() || checkOut <= checkIn) return NextResponse.json({ error: "Choose a check-in date and a later check-out date." }, { status: 400 });
  const adults = Math.min(24, Math.max(1, Math.floor(Number(q.get("adults")) || 1)));
  const ages = agesFrom(q.get("ages")).slice(0, 12);
  try {
    const ctx = { today: todayInAddis(), offers: await loadOffers(db) };
    const rooms = await Promise.all((await orderedRoomTypes(db)).map(async (rt) => {
      const price = quote(checkIn, checkOut, rt.baseRate, await loadSeasonRates(db, rt.id), Number(process.env.TAX_RATE ?? 0.18), undefined, ctx);
      return { slug: rt.slug, name: rt.name, info: infoOf(rt), free: rt.units - (await maxBooked(db, rt.id, checkIn, checkOut)), perNight: Math.round(price.rooms / price.nights), total: price.total };
    }));
    return NextResponse.json(groupOptions(rooms, adults, ages));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
