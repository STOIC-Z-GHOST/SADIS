import { NextResponse } from "next/server";
import { db } from "@/db";
import { seasonFor } from "@/lib/pricing";
import { bookedByNight, loadSeasonRates, orderedRoomTypes, todayInAddis } from "@/lib/data";

// One calendar for the whole hotel: cheapest nightly rate, season colour, and "booked" only when every room type is full.
async function handle(req: Request) {
  const q = new URL(req.url).searchParams;
  const [month, room] = [q.get("month") ?? "", q.get("room")];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return NextResponse.json({ error: "Invalid month" }, { status: 400 });
  const types = (await orderedRoomTypes(db)).filter((t) => !room || t.slug === room);
  if (room && !types.length) return NextResponse.json({ error: "Unknown room", days: [], room: null }, { status: 404 });
  const [y, m] = [Number(month.slice(0, 4)), Number(month.slice(5))];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const [from, to] = [`${month}-01`, `${month}-${String(last).padStart(2, "0")}`];
  const per = await Promise.all(types.map(async (rt) => ({ rt, seasons: await loadSeasonRates(db, rt.id), booked: await bookedByNight(db, rt.id, from, to) })));
  const today = todayInAddis();
  const days = Array.from({ length: last }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`;
    const open = per.filter((p) => (p.booked[date] ?? 0) < p.rt.units);
    const cheapest = (open.length ? open : per).map((p) => seasonFor(date, p.seasons, p.rt.baseRate)).sort((a, b) => a.rate - b.rate)[0];
    return { date, rate: cheapest?.rate ?? 0, kind: cheapest?.kind ?? "low", soldOut: per.length > 0 && open.length === 0, past: date < today };
  });
  return NextResponse.json({ days, room: room ? { slug: types[0].slug, name: types[0].name } : null });
}

export async function GET(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    console.error("calendar failed:", e);
    return NextResponse.json({ error: "Could not load availability. Please try again in a moment." }, { status: 500 });
  }
}
